// Confere, depois do build, se o Worker e o KV gerados são os do ambiente pedido.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const targets = {
	main: ['filhodoed-github-io', 'cb88021ebdcb461e8fe427c4680d7990'],
	dev: ['filhodoed-github-io-dev', 'a76122ac844242cba92793b0891b9184'],
};
const built = JSON.parse(readFileSync('dist/server/wrangler.json', 'utf8'));

assert.deepEqual(
	[built.name, ...built.kv_namespaces.map(({ id }) => id)],
	targets[process.env.CLOUDFLARE_ENV || 'main'],
);
console.log(`Destino conferido: ${built.name}`);
