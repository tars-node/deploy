'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

test('CLI help and offline cached deployment package', t => {
    const cwd = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'deploy-'));
    t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
    const cli = path.resolve(__dirname, '../bin/tars-deploy');
    assert.match(execFileSync(process.execPath, [cli, '--help'], {encoding: 'utf8'}), /Usage: tars-deploy/);
    const agent = '_build/Hello/Hello/tars_nodejs/node-agent';
    fs.mkdirSync(path.join(cwd, agent), {recursive: true});
    fs.writeFileSync(path.join(cwd, agent, 'index.js'), '// cached agent');
    fs.writeFileSync(path.join(cwd, 'app.js'), 'console.log("started")');
    fs.writeFileSync(path.join(cwd, 'old.tgz'), 'ignore');
    fs.mkdirSync(path.join(cwd, '.git'));
    fs.writeFileSync(path.join(cwd, '.git/config'), 'ignore');
    execFileSync(process.execPath, [cli, 'Hello', '--cache', '--nonode'], {
        cwd, timeout: 20000, env: {...process.env, npm_config_offline: 'true'}
    });
    const files = execFileSync('tar', ['-tzf', 'Hello.tgz'], {cwd, encoding:'utf8'});
    assert.doesNotMatch(files, /\.git|old\.tgz/);
    assert.match(files, /node-agent\/index.js/);
    execFileSync('tar', ['-xzf', 'Hello.tgz'], {cwd});
    const output = execFileSync(process.execPath, ['Hello/Hello/src/app.js'], {cwd, encoding:'utf8'});
    assert.equal(output.trim(), 'started');
    assert.ok(!fs.existsSync(path.join(cwd, '_build')));
});
