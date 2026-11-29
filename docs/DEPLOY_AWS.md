# Deploy on AWS (Free Tier) — Step by Step

This guide is for a complete beginner. Follow it in order. It uses:

- **MongoDB Atlas M0** (free forever) for the database
- **One EC2 instance** (free tier) for the backend API
- **One S3 bucket** (free tier) for the React frontend

> **Golden rules to avoid any bill**
> - Use only region **Asia Pacific (Mumbai) ap-south-1**. Check the region name at the top right of the AWS console every time.
> - Only pick options marked **"Free tier eligible"**.
> - Create only **one** EC2 instance. Do **not** create: Elastic IP, extra EBS volumes, Load Balancer, NAT Gateway, RDS, or anything in another region.
> - Delete everything after your evaluation (Part 8).

Free tier limits change over time and depend on when your AWS account was created. Always read the "Free tier" label on the screen before you click Create.

---

## Part 1 — Zero spend budget alert (do this first)

1. Sign in to the AWS console as the root user (or your admin user).
2. In the top search bar type **Budgets** and open **AWS Budgets** (under Billing and Cost Management).
3. Click **Create budget**.
4. Choose **Use a template (simplified)**.
5. Select **Zero spend budget**.
6. Budget name: `zero-spend`.
7. Email recipients: type your email.
8. Click **Create budget**.

You will now get an email as soon as anything costs even $0.01.

Also set the region: at the top right, click the region name and choose **Asia Pacific (Mumbai) ap-south-1**.

---

## Part 2 — MongoDB Atlas (free M0 cluster)

1. Go to https://www.mongodb.com/cloud/atlas/register and create a free account.
2. Click **Create** (or **Build a Database**).
3. Choose **M0 Free**.
4. Provider: **AWS**. Region: **Mumbai (ap-south-1)**.
5. Cluster name: `sms-cluster`. Click **Create Deployment**.
6. **Create a database user**: username `smsuser`, click **Autogenerate Secure Password**, copy the password somewhere safe. Click **Create Database User**.
7. **Network access**: for now click **Add My Current IP Address** (so you can seed from your laptop). Later you will add the EC2 IP.
8. Click **Choose a connection method** → **Drivers** → copy the connection string. It looks like:
   `mongodb+srv://smsuser:<db_password>@sms-cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority`
9. Replace `<db_password>` with your password and add the database name `student_management` before the `?`:
   `mongodb+srv://smsuser:YOURPASSWORD@sms-cluster.xxxxx.mongodb.net/student_management?retryWrites=true&w=majority`

If your password has special characters like `@` or `#`, it must be URL-encoded, or simply generate a password with only letters and numbers.

---

## Part 3 — Launch one EC2 instance

1. In the AWS console search bar type **EC2** and open it. Confirm region is **Mumbai**.
2. Click **Launch instance**.
3. **Name**: `sms-backend`.
4. **Application and OS Images**: choose **Ubuntu**, then **Ubuntu Server 24.04 LTS** (it should say **Free tier eligible**).
5. **Instance type**: choose **t2.micro** or **t3.micro**, whichever shows **Free tier eligible**.
6. **Key pair**: click **Create new key pair** → name `sms-key` → type **RSA** → format **.pem** → **Create key pair**. The file downloads. Keep it safe; you cannot download it again.
7. **Network settings** → click **Edit**:
   - Keep the default VPC and **Auto-assign public IP: Enable**.
   - **Create security group**, name `sms-sg`.
   - Rule 1: Type **SSH**, port 22, Source type **My IP**.
   - Click **Add security group rule**. Rule 2: Type **Custom TCP**, Port range **5000**, Source type **Anywhere (0.0.0.0/0)**. (The browser of every user must reach the API.)
8. **Configure storage**: leave the default **8 GiB gp3** (or gp2). Do not increase it.
9. Leave **Advanced details** as is.
10. Click **Launch instance**, then **View all instances**.
11. Wait until **Instance state** is **Running** and **Status check** shows **2/2 checks passed**.
12. Click the instance and copy its **Public IPv4 address** (for example `13.233.10.20`). We will call it `EC2_IP`.

> Do not allocate an Elastic IP. The public IP may change if you **stop** and start the instance. Just keep it running during evaluation, or update the IP in the steps below if it changes.

### Allow EC2 in Atlas

In Atlas → **Network Access** → **Add IP Address** → enter `EC2_IP` → **Confirm**.

---

## Part 4 — Connect to EC2 and install the backend

### 4.1 Connect with SSH

Easiest way: in the EC2 console select the instance → **Connect** → **EC2 Instance Connect** → **Connect**. A terminal opens in the browser.

Or from your laptop terminal (in the folder where `sms-key.pem` is):

```bash
chmod 400 sms-key.pem              # macOS/Linux only
ssh -i sms-key.pem ubuntu@EC2_IP
```

On Windows PowerShell the `ssh` command works the same way; skip `chmod`.

### 4.2 Install Node.js, git and PM2

Run these on the EC2 terminal:

```bash
sudo apt update && sudo apt upgrade -y
sudo timedatectl set-timezone Asia/Kolkata
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git
sudo npm install -g pm2
node -v && npm -v
```

The timezone matters: "today" for attendance is the server's local date.

### 4.3 Get the code

Push your project to GitHub first (do not commit any `.env` file; `.gitignore` already excludes it). Then:

```bash
git clone https://github.com/<your-username>/<your-repo>.git sms
cd sms/server
npm install
```

### 4.4 Create the server .env

```bash
cp .env.example .env
nano .env
```

Fill it in:

```
PORT=5000
MONGO_URI=mongodb+srv://smsuser:YOURPASSWORD@sms-cluster.xxxxx.mongodb.net/student_management?retryWrites=true&w=majority
JWT_SECRET=<paste a long random string>
JWT_EXPIRES_IN=1d
CLIENT_URL=http://<your-bucket-name>.s3-website.ap-south-1.amazonaws.com
```

Generate a random secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Save in nano: `Ctrl+O`, `Enter`, then `Ctrl+X`.

You will know the exact S3 URL after Part 5. You can come back and edit `CLIENT_URL` then (and run `pm2 restart sms-api`).

### 4.5 Seed the database

```bash
npm run seed
```

You should see the counts table and the three demo logins. (You can also run the seed from your laptop instead; it uses the same Atlas database.)

### 4.6 Start with PM2 and enable auto-start on reboot

```bash
pm2 start src/index.js --name sms-api
pm2 save
pm2 startup
```

`pm2 startup` prints one command that starts with `sudo env PATH=...`. Copy that full line, paste it and press Enter. Then run `pm2 save` once more.

Check it:

```bash
pm2 status
curl http://localhost:5000/api/health
```

From your laptop browser open `http://EC2_IP:5000/api/health`. You should see `{"status":"ok"}`.

Useful commands: `pm2 logs sms-api`, `pm2 restart sms-api`.

---

## Part 5 — Frontend on S3 static website hosting

### 5.1 Build the React app (on your laptop)

In `client/.env` set the API URL to your EC2:

```
VITE_API_URL=http://EC2_IP:5000/api
```

Then build:

```bash
cd client
npm run build
```

This creates the `client/dist` folder.

### 5.2 Create the bucket

1. AWS console → search **S3** → **Create bucket**.
2. Region: **Asia Pacific (Mumbai) ap-south-1**.
3. Bucket name: something unique, for example `sms-frontend-yourname-2025` (lowercase, no spaces).
4. **Object Ownership**: ACLs disabled (default).
5. **Block Public Access settings**: **uncheck** "Block all public access" and tick the warning box "I acknowledge...".
6. Leave versioning **disabled**. Click **Create bucket**.

### 5.3 Turn on static website hosting

1. Open the bucket → **Properties** tab → scroll to **Static website hosting** → **Edit**.
2. **Enable**. Hosting type: **Host a static website**.
3. Index document: `index.html`
4. Error document: `index.html` (this makes page refresh work on routes like `/admin/students`).
5. **Save changes**. Copy the **Bucket website endpoint**, for example:
   `http://sms-frontend-yourname-2025.s3-website.ap-south-1.amazonaws.com`

### 5.4 Bucket policy (public read)

Bucket → **Permissions** tab → **Bucket policy** → **Edit**, paste this, replace the bucket name, and **Save**:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::sms-frontend-yourname-2025/*"
    }
  ]
}
```

### 5.5 Upload the build

1. Bucket → **Objects** tab → **Upload**.
2. Open your `client/dist` folder. Drag **the contents** (index.html, assets folder, etc.), not the `dist` folder itself.
3. Click **Upload**.

Open the bucket website endpoint in your browser. You should see the login page.

---

## Part 6 — CORS between S3 and EC2

The browser loads the app from the S3 URL and calls the API on EC2, so the API must allow the S3 origin.

1. SSH into EC2 and edit `~/sms/server/.env`.
2. Set `CLIENT_URL` to the exact bucket website endpoint, with `http://` and **no trailing slash**:
   ```
   CLIENT_URL=http://sms-frontend-yourname-2025.s3-website.ap-south-1.amazonaws.com
   ```
   For more than one origin (for example also local dev) separate with commas:
   `CLIENT_URL=http://sms-frontend-....amazonaws.com,http://localhost:5173`
3. Restart: `pm2 restart sms-api`.

Now log in on the S3 site with `admin@college.edu / Admin@123`.

**Mixed content note:** the S3 website endpoint is `http://`, and the API is `http://` too, so the browser allows it. Do not open the site through an `https://` S3 URL or the API calls will be blocked.

### Troubleshooting

| Problem | Fix |
|---------|-----|
| "Cannot reach the server" on login | Is port 5000 open in the security group? Is `pm2 status` online? Is `VITE_API_URL` correct in the build? Rebuild and re-upload after changing it. |
| CORS error in browser console | `CLIENT_URL` must match the S3 endpoint exactly. Restart PM2 after editing. |
| `Could not connect to MongoDB` in `pm2 logs` | Add the EC2 public IP in Atlas Network Access. Check user/password in `MONGO_URI`. |
| 403 Forbidden on the S3 site | Bucket policy missing, or Block Public Access is still on. |
| Page refresh shows 404 | Set the Error document to `index.html` in static website hosting. |
| EC2 IP changed | You stopped/started the instance. Update Atlas Network Access, `VITE_API_URL` (rebuild + re-upload). |

---

## Part 7 — Things that cost money (avoid)

| Do NOT use | Why |
|------------|-----|
| A second EC2 instance or a bigger type (t3.small, etc.) | Free tier covers only one micro instance |
| Elastic IP | Public IPv4 addresses and unattached Elastic IPs are charged |
| Extra EBS volumes or more than the default 8 GB | Storage beyond the free tier is charged |
| Snapshots / AMIs | Stored snapshots are charged |
| Any region other than ap-south-1 | Easy to forget resources there |
| NAT Gateway | Charged per hour + per GB |
| Load Balancer (ALB/NLB) | Charged per hour |
| RDS database | We use Atlas M0 instead |
| CloudFront / Route 53 domain | Not needed for this project |

Note: AWS charges for public IPv4 addresses in some cases, and the free tier may cover only a limited amount each month. Check **Billing → Free Tier** in the console from time to time. Your zero-spend budget will email you if anything is charged.

---

## Part 8 — Delete everything after evaluation

Do this as soon as your evaluation is done.

1. **EC2**: EC2 → Instances → select `sms-backend` → **Instance state** → **Terminate instance** → confirm. (The 8 GB volume is deleted automatically with it.)
2. **Security group** (optional, free): EC2 → Security Groups → select `sms-sg` → Actions → Delete (after the instance is terminated).
3. **Key pair** (optional, free): EC2 → Key Pairs → delete `sms-key`.
4. **S3**: S3 → select the bucket → **Empty** → type `permanently delete` → confirm. Then select it again → **Delete** → type the bucket name → confirm.
5. **Check for leftovers**: EC2 → **Elastic IPs**, **Volumes**, **Snapshots** should all be empty in Mumbai.
6. **Atlas** (optional): Atlas → your cluster → `...` → **Terminate**. (M0 is free, so you can also keep it.)
7. Open **Billing and Cost Management → Bills** after a day or two and confirm the amount is $0.00.
