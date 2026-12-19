import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readPackage, score } from '../apps/vocabulary-test/js/listening-format.js';

const fixture = () => ({
  title:'Home practice', id:'test',
  tracks:[
    {title:'Booking', mime:'audio/wav', sound:'UklGRg==', parts:[[0,5],[5,12]],
      questions:[{num:6,q:'Choose a day.',o:['Mon','Tue','Fri'],a:'b'},
        {num:7,q:'Street',o:[],a:'Church Road/Church Rd'}]},
    {name:'Travel', sound:'SUQz', questions:[{q:'Arrival time',o:[]}]}
  ]
});
const pack = data => readPackage(JSON.stringify(data));

test('single lesson and the offline HTML export share one data model', () => {
  const json = JSON.stringify(fixture());
  const html = '<script>window.notALesson = true;\r\nconst lesson='+json+';\r\nconst tracks=lesson.tracks;\r\n</script>';
  const lesson = readPackage(html);
  assert.deepEqual(lesson, readPackage(json));
  assert.equal(lesson.tracks[1].title,'Travel');
  assert.equal(lesson.tracks[0].questions[0].a,'B');
  assert.equal(lesson.total,3);
  assert.equal(lesson.keyed,2);
  assert.equal(lesson.tracks[1].mime,'audio/mpeg');
  assert.equal(lesson.tracks[1].questions[0].num,1);
});
test('only JSON literals are accepted and only recognised fields survive', () => {
  assert.throws(()=>readPackage('<script>const lesson={title:run()};\nconst tracks=lesson.tracks;</script>'));
  assert.throws(()=>readPackage('<html>no lesson</html>'));
  const raw=fixture();
  raw.html='<b>not a label</b>';
  raw.tracks[0].questions[0].extra='not needed';
  const lesson=pack(raw);
  assert.equal(lesson.html, undefined);
  assert.equal(lesson.tracks[0].questions[0].extra, undefined);
});
test('bad audio, clip ranges, incomplete options, invalid keys and duplicate numbers fail before display', () => {
  for (const change of [
    t=>t.mime='text/html',t=>t.sound='https://example.test/a.mp3',t=>t.sound='',
    t=>t.parts=[[7,2]], t=>t.parts=[[-1,1]], t=>t.parts=[[1,3],[4,5],[8,10]],
    t=>t.questions[0].a='D',t=>t.questions[0].o=['Monday'], t=>t.questions[1].a='a//b',
    t=>t.questions[0].q=' ',t=>t.questions[1].num=6,t=>t.questions=[],t=>t.questions[0].o=['a',null]
  ]) {
    const raw=fixture();
    change(raw.tracks[0]);
    assert.throws(()=>pack(raw));
  }
});
test('tracks have separate answers, free text accepts alternatives, and only keyed questions affect points', () => {
  const lesson=pack(fixture());
  const result=score(lesson,{'0-0':'B','0-1':' church   RD ','1-0':'answer'});
  assert.equal(result.filled,3);
  assert.equal(result.correct,2);
  assert.equal(result.grade,10);
  assert.equal(result.rows[1][0].right,null);
  const partial=score(lesson,{'0-0':'A','0-1':'Church Road'});
  assert.equal(partial.grade,5);
  assert.equal(partial.filled,2);
  assert.equal(score(lesson,{}).grade,0);
});
test('a lesson without a key can be submitted without a misleading zero', () => {
  const raw=fixture();raw.tracks.shift();
  const result=score(pack(raw),{'0-0':'ten o’clock'});
  assert.equal(result.grade,null);
  assert.equal(result.filled,1);
});
test('dropping a conventional JSON quiz delegates to the existing exam loader', () => {
  const raw = {testTitle:'Old quiz',questions:[{question:'Old?'}]};
  let delegated;
  assert.equal(readPackage(JSON.stringify(raw), data=>{delegated=data;}),null);
  assert.deepEqual(delegated,raw);
  assert.throws(()=>pack(raw));
});
test('the student reader never renders the teacher HTML or opens remote media', async () => {
  const source = await readFile(new URL('../apps/vocabulary-test/js/homework.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/\.innerHTML|\.srcdoc|eval\(|new Function\(|\bfetch\(/);
  assert.match(source,/URL\.createObjectURL/);
  assert.match(source,/SpaceSuite\?\.profile/);
});
