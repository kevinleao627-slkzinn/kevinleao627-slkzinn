import { readFile, writeFile, mkdir } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
const login = config.username || process.env.GITHUB_REPOSITORY_OWNER;
if (!token || !login) {
  console.log('Sem GITHUB_TOKEN ou usuário: os cards usarão dados de exemplo.');
  process.exit(0);
}
const query = `query($login:String!){ user(login:$login){
  contributionsCollection{ totalCommitContributions
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } }
  pullRequests{ totalCount } issues{ totalCount }
  repositories(first:100, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, orderBy:{field:STARGAZERS,direction:DESC}){
    totalCount nodes{ name url description stargazerCount
      primaryLanguage{ name color }
      repositoryTopics(first:3){ nodes{ topic{ name } } }
      languages(first:10){ edges{ size node{ name } } } } } } }`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'User-Agent': 'profile-cards' },
  body: JSON.stringify({ query, variables: { login } }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
await mkdir(new URL('./data/', import.meta.url), { recursive: true });
await writeFile(new URL('./data/github.json', import.meta.url), JSON.stringify(json.data.user));
const avatar = await fetch(`https://github.com/${login}.png?size=460`);
if (avatar.ok) await writeFile(new URL('./data/avatar.png', import.meta.url), Buffer.from(await avatar.arrayBuffer()));
console.log('Dados salvos.');
