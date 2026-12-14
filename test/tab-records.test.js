import test from "node:test";
import assert from "node:assert/strict";
import {createRun, challengePlan, applyAction, independentCount} from "../dist/src/session.js";
import * as storage from "../dist/src/storage.js";

test("each tab saves only its run against the newest completed records", () => {
  const data = new Map();
  const device = {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const a = storage.openSession(device), b = storage.openSession(device);
  let run = createRun(1, "first");
  for (const index of challengePlan(run.puzzle).rotations) run = applyAction(run,{type:"rotate",index});
  assert.ok(a.save(run));
  const next = b.save(createRun(2,"second"));
  assert.equal(independentCount(next),1);
  assert.deepEqual(next.recent.map(r=>r.seed), ["second","first"]);
  storage.clearStore(device);
  assert.equal(independentCount(a.save(createRun(3,"third"))),0);
  device.setItem(storage.SESSION_KEY,"bad");
  assert.equal(b.save(createRun(2,"second")),null);
  assert.equal(device.getItem(storage.SESSION_KEY),"bad");
});
