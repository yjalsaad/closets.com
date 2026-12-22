// A small list of product ids kept in this browser (saved pieces, recently seen). Storage may be blocked: then it lives in memory.
import { useCallback, useEffect, useState } from 'react';

const read = k => { try { const v = JSON.parse(window.localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.map(String).slice(0, 60) : []; } catch (e) { return []; } };

export default function useStored(k) {
  const [ids, setIds] = useState([]);
  useEffect(() => { setIds(read(k)); }, [k]);   // after mount: the prerendered page has no storage
  const update = useCallback(fn => setIds(cur => {
    const next = fn(cur); try { window.localStorage.setItem(k, JSON.stringify(next)); } catch (e) { /* memory only */ } return next;
  }), [k]);
  return [ids, update];
}
