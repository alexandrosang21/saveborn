// Turns data/nordic-souls.json into the lookups the save reader and the demo need.
export const openDb = j => ({
  map: new Map(j.quests.map(q => [q.owner.toLowerCase() + ':' + q.local, q])),
  list: j.list,
  name: key => { if (!key) return; const at = key.lastIndexOf(':'); return j.names[key.slice(0, at)]?.[(+key.slice(at + 1)).toString(36)]; },
  global: key => j.globals[key],
});
