import * as api from './index';

const USAGE = `gplay-kit <method> <arg> [--lang en] [--country us] [--num 20] [--category GAME] [--short]

Methods:
  app <appId>            search <term>        suggest <term>
  developer <devId>      similar <appId>      permissions <appId>
  reviews <appId>        list [--category X]  categories
Output is JSON on stdout. Errors go to stderr with exit code 1.`;

function parse(argv: string[]) {
  const flags: Record<string, string | boolean> = {};
  const pos: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else flags[key] = true;
    } else pos.push(a);
  }
  return { flags, pos };
}

export async function run(argv: string[], out: (s: string) => void = console.log): Promise<number> {
  const { flags, pos } = parse(argv);
  const [method, arg] = pos;
  if (!method || flags.help) {
    out(USAGE);
    return method ? 0 : 1;
  }
  const common = {
    lang: typeof flags.lang === 'string' ? flags.lang : undefined,
    country: typeof flags.country === 'string' ? flags.country : undefined,
    num: typeof flags.num === 'string' ? Number(flags.num) : undefined,
  };
  const calls: Record<string, () => Promise<unknown>> = {
    app: () => api.app({ ...common, appId: arg as string }),
    search: () => api.search({ ...common, term: arg as string }),
    suggest: () => api.suggest({ ...common, term: arg as string }),
    developer: () => api.developer({ ...common, devId: arg as string }),
    similar: () => api.similar({ ...common, appId: arg as string }),
    permissions: () => api.permissions({ ...common, appId: arg as string, short: flags.short === true }),
    reviews: () => api.reviews({ ...common, appId: arg as string }),
    list: () => api.list({ ...common, category: typeof flags.category === 'string' ? flags.category : undefined }),
    categories: () => api.categories(common),
  };
  const call = calls[method];
  if (!call) {
    console.error(`Unknown method "${method}"\n\n${USAGE}`);
    return 1;
  }
  try {
    out(JSON.stringify(await call(), null, 2));
    return 0;
  } catch (e) {
    console.error(`${(e as Error).name}: ${(e as Error).message}`);
    return 1;
  }
}

const isMain = typeof process !== 'undefined' && process.argv[1] && /cli\.(js|cjs|mjs|ts)$/.test(process.argv[1]);
if (isMain) run(process.argv.slice(2)).then((c) => process.exit(c));
