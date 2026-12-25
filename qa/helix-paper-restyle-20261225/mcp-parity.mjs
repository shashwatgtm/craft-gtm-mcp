// From the built candidate checkout, pass a built e3ef6294 directory with its locked dependencies.
// node qa/helix-paper-restyle-20261225/mcp-parity.mjs <release-checkout> > mcp-parity.json
// The default profile gets the full region, sector, field and hardening suites.
// Slice and Wave repeat the direct fixtures and probes, with the Wave matrix added to Wave.
// Each distinct serialized request is compared once per profile.
// Nothing from the answer bodies or fixture values is printed.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const release = resolve(process.argv[2]);
const file = name => resolve(release, 'tests', name);
const fixture = name => JSON.parse(readFileSync(file('fixtures/' + name + '.json')));
const load = name => import(pathToFileURL(file(name + '.mjs')));
const { inputs } = await load('hardening-20261224/fixtures');
const { invalidCases } = await load('helpers/invalid-input-cases');
const { seedCases, verticalCases, regionCases, caseArgs } = await load('p1-regions-cases');
const { default: qfix } = await load('fixtures/qfix-rtm-cases');
const digest = text => createHash('sha256').update(text).digest('hex');

function endpoint(cwd, profile) {
  // The optional profiles follow tests/hardening-20261224/harness.mjs.
  const args = profile === 'current' ? ['dist/index.js'] : ['--input-type=module', '-e',
    "import { BUILD_PROFILE } from './dist/build-profile.js';" +
    "BUILD_PROFILE.profile = process.argv[1]; await import('./dist/index.js');", profile];
  const child = spawn(process.execPath, args, {cwd, stdio:['pipe','pipe','inherit']});
  const lines = createInterface({input: child.stdout, crlfDelay: Infinity})[Symbol.asyncIterator]();
  let id = 0;
  const send = body => child.stdin.write(JSON.stringify({jsonrpc:'2.0', ...body}) + '\n');
  async function rpc(method, params={}) {
    send({method, params, id: ++id});
    const {value} = await lines.next();
    const reply = JSON.parse(value);
    assert.equal(reply.id, id);
    assert.ok(reply.result && !reply.error, method);
    assert.ok(value.includes('"result":' + JSON.stringify(reply.result)));
    return reply.result;
  }
  async function start() {
    await rpc('initialize', {protocolVersion:'2025-06-18', capabilities:{}, clientInfo:{name:'paper-review', version:'1'}});
    send({method:'notifications/initialized'});
  }
  return {rpc, start, close: () => child.kill()};
}

// Reuse the exact generated arguments from four suites without copying their test logic.
// Observe incoming tool requests only inside a separate baseline test process.
function generated(suite) {
  const source = `
    import { Server } from '@modelcontextprotocol/sdk/server/index.js';
    const receive = Server.prototype._onrequest;
    Server.prototype._onrequest = function (request, extra) {
      if (request.method === 'tools/call') console.log('PARITY ' + JSON.stringify(request.params));
      return receive.call(this, request, extra);
    };
    await import('./tests/${suite}.test.mjs');
  `;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', source], {
    cwd: release, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    env: {...process.env, CRAFT_UPDATE_SNAPSHOTS:'0'},
  });
  assert.equal(child.status, 0, suite);
  const records = child.stdout.split('\n').filter(line => line.startsWith('PARITY '));
  assert.ok(records.length, suite);
  return records.map(line => JSON.parse(line.slice(7)));
}

function* cases(tools, profile) {
  const pinned = fixture('invalid-input-parity').cases;
  for (const tool of tools) {
    const {name, inputSchema} = tool;
    yield ['hardening', name, inputs[name]];
    const invalid = [...invalidCases(tool)];
    if (pinned[name]) assert.deepEqual(invalid.map(([label]) => label).sort(), Object.keys(pinned[name]).sort());
    for (const [,args] of invalid) yield ['invalidFixture', name, args];
    const field = inputSchema.required[0];
    for (const v of [false, [' '], {unknown: true}]) {
      yield ['additionalInvalid', name, {...inputs[name], [field]: v}];
    }
  }
  for (const [name, variants] of Object.entries(fixture('wave2-widgets'))) {
    for (const args of Object.values(variants)) yield ['wave', name, args];
  }
  const event = fixture('wave2-widgets').event_portfolio_plan.normal;
  for (const {input} of fixture('event-source-parity')) {
    yield ['event', 'event_portfolio_plan', {...event, types:[input]}];
  }
  for (const {tool, args, field, blank} of fixture('missing-input-cases')) {
    yield ['missing', tool, args];
    const altered = structuredClone(args);
    const path = field.split('.');
    const parent = path.slice(0,-1).reduce((p,k) => p[k], altered);
    if (blank) parent[path.at(-1)] = '';
    else delete parent[path.at(-1)];
    yield ['missing', tool, altered];
  }
  yield ['missing', 'pmf_scorecard', fixture('missing-input-sweep-case')];
  const booking = fixture('field-eval-booking');
  yield ['booking', booking.tool, booking.arguments];
  for (const [repo,,name,args] of qfix) if (repo === 'craft') yield ['routing', name, args];
  for (const {tool, args} of [
    ...seedCases,
    ...fixture('segment-check/existing-tool-responses').cases,
    ...fixture('scale-paid-check/main-ec13f3f-other-tools'),
    ...fixture('p1-regions-no-region-baseline').rows,
  ]) yield ['regression', tool, args];
  const {_note, ...segment} = fixture('segment-check/guide-29-inputs');
  yield ['segment', 'segment_and_seat_cut_check', segment];
  yield ['paid', 'scale_paid_check', fixture('scale-paid-site/sample')];
  for (const f of readdirSync(file('fixtures/scale-paid-check')).filter(f => /^rt\d+/.test(f)).sort()) {
    const row = fixture('scale-paid-check/' + f.slice(0,-5));
    yield ['paid', 'scale_paid_check', row.input ?? row];
  }
  if (profile === 'current') {
    for (const [vertical, product] of verticalCases) for (const [region, alias] of regionCases) {
      for (const seed of seedCases) for (const phrase of [`We sell in ${region}.`,`We sell in ${alias}.`,`We do not sell in ${region}.`]) {
        yield ['regional', seed.tool, caseArgs(seed, vertical, product + '. ' + phrase)];
      }
    }
    for (const message of fixture('run40s-old-echo-inputs')) {
      yield ['echo', 'pmf_scorecard', {...inputs.pmf_scorecard, customer_feedback: message}];
    }
    const sectors = fixture('run20-sector-table');
    for (const {text} of [...sectors.descriptions, ...fixture('run21-subtype-table').rows]) {
      yield ['sector', 'pmf_scorecard', {...inputs.pmf_scorecard, product: text}];
    }
    for (const {seller, buyer} of sectors.toolcalls) {
      yield ['sector', 'customer_interview_kit', {...inputs.customer_interview_kit, product_context:seller.join(' '), target_persona:buyer.join(' ')}];
    }
    for (const suite of ['release-field-scenarios','field-evals','hardening-20261224/current']) {
      for (const {name,arguments:args} of generated(suite)) yield [suite, name, args];
    }
  }
  if (profile === 'wave') {
    for (const {name,arguments:args} of generated('hardening-20261224/wave')) yield ['waveMatrix',name,args];
  }
}

async function compare(profile) {
  const endpoints = [endpoint(release, profile), endpoint(process.cwd(), profile)];
  const both = (method, params) => Promise.all(endpoints.map(v => v.rpc(method,params)));
  const exact = ([a,b]) => assert.ok(JSON.stringify(a) === JSON.stringify(b));
  try {
    await Promise.all(endpoints.map(v => v.start()));
    const lists = await both('tools/list');
    const tools = lists[0].tools;
    const metaChanges = tools.flatMap(({name, _meta}) => {
      const next = lists[1].tools.find(t => t.name === name)?._meta;
      return JSON.stringify(_meta) === JSON.stringify(next) ? [] : [{name, old: _meta, next}];
    });
    assert.deepEqual(metaChanges, []);
    exact(lists);
    const report = {profile, tools:tools.length, listBytes:Buffer.byteLength(JSON.stringify(lists[0])),
      listSHA256:digest(JSON.stringify(lists[0])), metaChanges, reads:0,
      compared:0, textDifferences:[], resultDifferences:[], byTool:{}, bySource:{}};
    const resources = await both('resources/list');
    exact(resources);
    report.advertised = resources[0].resources.map(r => r.uri);
    exact(await both('resources/templates/list'));
    const addresses = fixture('legacy-panel-addresses-20261223').addresses;
    const read = async uri => {
      const [a,b] = await both('resources/read',{uri});
      const [{text:prior,...left}] = a.contents;
      const [{text:next,...right}] = b.contents;
      exact([left,right]);
      assert.equal(right.uri, uri);
      assert.ok(prior !== next && /Instrument Sans/i.test(next) && /Fraunces/i.test(next));
      report.reads++;
      return next;
    };
    await read('ui://helix/results/v1.html');
    for (const alias of addresses) {
      const name = alias.split('/').at(-1).slice(0,-5);
      const fixed = await read(`ui://helix/${name}/v1.html`);
      assert.ok(await read(alias) === fixed);
      assert.ok(await read(`ui://helix-wave3-2a5175a92f30/${name}.html`) === fixed);
      assert.ok(await read(`ui://helix-wave3-4b162043a627/${name}.html`) === fixed);
    }
    const seen = new Set();
    const names = new Set(tools.map(t => t.name));
    const texts = result => result.content.filter(item => item.type === 'text').map(item => Buffer.from(item.text,'utf8'));
    for (const [source,name,args] of cases(tools,profile)) {
      const params = {name,arguments:args};
      const key = JSON.stringify(params);
      if (!names.has(name)) {
        assert.ok(['gtm_motion_diagnostic','event_portfolio_plan','prompt_structure_check'].includes(name));
        continue;
      }
      if (seen.has(key)) continue;
      seen.add(key);
      const [a,b] = await both('tools/call',params);
      const label = [report.compared+1, source, name];
      const aa = texts(a), bb = texts(b);
      assert.ok(aa.length);
      if (source === 'additionalInvalid') assert.ok(a.isError, name);
      if (aa.length !== bb.length || aa.some((buf,i) => !buf.equals(bb[i]))) report.textDifferences.push(label);
      if (JSON.stringify(a) !== JSON.stringify(b)) report.resultDifferences.push(label);
      report.compared++;
      report.byTool[name] = (report.byTool[name] ?? 0) + 1;
      report.bySource[source] = (report.bySource[source] ?? 0) + 1;
      if (report.compared % 500 === 0) console.error(profile, report.compared, source);
    }
    assert.equal(report.bySource.additionalInvalid, 3*tools.length);
    if (report.textDifferences.length || report.resultDifferences.length) process.exitCode = 1;
    return report;
  } finally {
    for (const endpoint of endpoints) endpoint.close();
  }
}
const reports = [];
for (const profile of ['current','slice','wave']) reports.push(await compare(profile));
console.log(JSON.stringify(reports, null, 2));
