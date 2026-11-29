import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { className } from '../lib/format';
import { Field } from './ui';

// Keeps the picked class + subject, pre-selecting ?subject=<id> from the URL.
export function usePickedSubject(subjects) {
  const [params] = useSearchParams();
  const [pick, setPick] = useState({ classId: '', subjectId: '' });
  useEffect(() => {
    const s = subjects?.find((x) => x._id === params.get('subject'));
    if (s) setPick({ classId: s.classRoom._id, subjectId: s._id });
  }, [subjects, params]);
  return [pick, setPick];
}

export default function SubjectPicker({ subjects, classId, subjectId, onChange }) {
  const classes = useMemo(() => {
    const map = new Map();
    subjects.forEach((s) => map.set(s.classRoom._id, s.classRoom));
    return [...map.values()];
  }, [subjects]);

  const inClass = subjects.filter((s) => s.classRoom._id === classId);

  return (
    <>
      <Field label="Class">
        <select className="input" value={classId} onChange={(e) => onChange({ classId: e.target.value, subjectId: '' })}>
          <option value="">Select class</option>
          {classes.map((c) => <option key={c._id} value={c._id}>{className(c)}</option>)}
        </select>
      </Field>
      <Field label="Subject">
        <select className="input" value={subjectId} disabled={!classId} onChange={(e) => onChange({ classId, subjectId: e.target.value })}>
          <option value="">Select subject</option>
          {inClass.map((s) => <option key={s._id} value={s._id}>{s.code} · {s.name}</option>)}
        </select>
      </Field>
    </>
  );
}
