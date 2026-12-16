// Everything plotted on the map. To add a skill, add one line to SKILLS:
//   id, label, hub it belongs to, places it was used, one-line description.

export const HUBS = [
  { id: 'resilience', label: 'Multi-region', text: 'Keeping a service up when a whole region goes down.' },
  { id: 'cloud', label: 'Cloud platforms', text: 'The platforms and services I build on.' },
  { id: 'ai', label: 'AI and agents', text: 'Putting AI agents and tools to work, backed by the Azure AI Fundamentals certification.' },
  { id: 'software', label: 'Software', text: 'Languages, frameworks and design, from front end to API.' },
  { id: 'delivery', label: 'Delivery', text: 'Getting changes out safely and seeing what they do in production.' },
  { id: 'people', label: 'Working with people', text: 'Explaining, agreeing and building things together.' },
];

// kind decides the symbol: place = job or project, cert = certification
export const PLACES = [
  { id: 'barclays', kind: 'place', label: 'Barclays', href: '#experience', text: 'Cloud Engineer Degree Apprentice in Public Cloud Engineering, August 2024 to present.' },
  { id: 'coachlane', kind: 'place', label: 'Coachlane', href: '#coachlane', text: 'A booking app for personal trainers that I am building with AI agents, working from a written spec with tests at every step.' },
  { id: 'errbnb', kind: 'place', label: 'ErrBnb', href: '#projects', text: 'An Airbnb-style booking site, built for my full-stack web development module.' },
  { id: 'boardgame', kind: 'place', label: 'Board game', href: '#projects', text: 'A Java simulation, built for my software design and architecture module.' },
  { id: 'zeura', kind: 'place', label: 'ZeuraCore', href: '#projects', text: 'My multiplayer airline simulation: over 10,000 lines of code with its own REST backend.' },
  { id: 'bots', kind: 'place', label: 'Discord bots', href: '#projects', text: 'Moderation, game and music bots, including paid commissions.' },
  { id: 'degree', kind: 'place', label: 'BSc degree', href: '#education', text: 'Digital and Technology Solutions at Manchester Metropolitan University. First in Years 1 and 2.' },
  { id: 'cert-ai', kind: 'cert', label: 'Azure AI Fundamentals', href: '#education', text: 'Microsoft certification covering AI workloads and the Azure services behind them.' },
  { id: 'cert-az', kind: 'cert', label: 'Azure Fundamentals', href: '#education', text: 'Microsoft certification covering core Azure services.' },
  { id: 'cert-aws', kind: 'cert', label: 'AWS Cloud Practitioner', href: '#education', text: 'AWS certification. I am now working towards Solutions Architect, Associate.' },
];

const SKILLS = [
  ['multi-region', 'Multi-region design', 'resilience', 'barclays', 'Supporting and developing a multi-region service that handles tens of thousands of requests a day.'],
  ['failover', 'Automatic failover', 'resilience', 'barclays', 'Traffic moves to a healthy region without anyone stepping in. Try it in the failover model below.'],
  ['route53', 'Route 53', 'resilience', 'barclays', 'DNS, health checks and geolocation routing on AWS.'],
  ['dns', 'DNS', 'resilience', 'barclays zeura', 'Record design and routing for multi-region services, and domains for my own servers.'],
  ['lb', 'Load balancing', 'resilience', 'barclays', 'Load balancers spreading requests inside each region.'],
  ['zero-downtime', 'Zero-downtime releases', 'resilience', 'barclays', 'Multi-region deployments with automatic rollback.'],

  ['aws', 'AWS', 'cloud', 'barclays cert-aws', 'Used at work, with the Cloud Practitioner certification.'],
  ['azure', 'Azure', 'cloud', 'barclays cert-az cert-ai', 'Used at work, with two Microsoft certifications.'],
  ['gcp', 'Google Cloud', 'cloud', '', 'Familiar with the platform alongside AWS and Azure.'],
  ['kubernetes', 'Kubernetes', 'cloud', 'barclays', 'Supporting and developing services that handle hundreds of thousands of requests a day.'],
  ['lambda', 'Lambda', 'cloud', 'barclays', 'Serverless functions as part of a multi-region service.'],
  ['ec2', 'EC2', 'cloud', 'barclays', 'Compute on AWS.'],
  ['cloudformation', 'CloudFormation', 'cloud', 'barclays', 'Infrastructure as code for multi-region deployments.'],
  ['linux', 'Linux', 'cloud', 'zeura degree', 'Set up and ran my own VPS from the command line.'],

  ['agents', 'AI agents', 'ai', 'coachlane', 'Working with agents that plan a task, use tools and report back.'],
  ['ai-automation', 'Workflow automation', 'ai', '', 'Using AI agents to take repetitive steps out of everyday workflows.'],
  ['ai-tools', 'AI coding tools', 'ai', 'coachlane', 'Working with coding agents such as Claude Code, and reviewing what they produce.'],
  ['azure-ai', 'Azure AI services', 'ai', 'cert-ai', 'Certified in the fundamentals of AI on Azure.'],
  ['genai', 'Generative AI', 'ai', 'cert-ai', 'What large language models are good at, and where they need checking.'],

  ['python', 'Python', 'software', 'barclays', 'Backend of an internal web application.'],
  ['java', 'Java', 'software', 'boardgame degree', 'Software design and architecture at university.'],
  ['spring', 'Spring Boot', 'software', 'boardgame', 'Used in my Java architecture project.'],
  ['architecture', 'Software architecture', 'software', 'barclays boardgame zeura degree', 'Design patterns, layered and event-driven systems.'],
  ['javascript', 'JavaScript', 'software', 'barclays errbnb zeura bots', 'In the browser and on Node.js.'],
  ['alpine', 'Alpine.js', 'software', 'barclays', 'Front end of an internal web application. This page uses it too.'],
  ['htmx', 'HTMX', 'software', 'barclays', 'Server-driven interfaces for an internal web application.'],
  ['vue', 'Vue', 'software', 'errbnb', 'Front end of my full-stack web development project.'],
  ['node', 'Node.js', 'software', 'errbnb zeura bots', 'APIs and bots.'],
  ['rest', 'REST APIs', 'software', 'barclays errbnb zeura', 'Designing, building and writing clients for them.'],
  ['auth', 'Authentication', 'software', 'errbnb zeura coachlane', 'Login, sessions and permission checks on the server.'],
  ['sql', 'SQL', 'software', 'errbnb degree', 'SQLite and MySQL, advanced queries and migrations.'],
  ['mongodb', 'MongoDB', 'software', 'zeura', 'Player, moderation and flight data.'],
  ['luau', 'Luau', 'software', 'zeura', 'Server and client game code.'],

  ['observe', 'Observe', 'delivery', '', 'Log analysis with Observe, a publicly available observability platform.'],
  ['gitlab', 'GitLab CI/CD', 'delivery', 'barclays', 'Pipelines that deploy, check and roll back.'],
  ['codedeploy', 'CodeDeploy', 'delivery', 'barclays', 'Zero-downtime deployments on AWS.'],
  ['monitoring', 'Monitoring', 'delivery', 'barclays', 'Health monitoring for a multi-region application.'],
  ['git', 'Git', 'delivery', 'barclays errbnb boardgame zeura bots coachlane', 'Branches, reviews and merge requests.'],
  ['testing', 'Automated testing', 'delivery', 'errbnb boardgame coachlane', 'Unit, API and browser tests.'],

  ['collaboration', 'Collaboration', 'people', 'barclays', 'Building and releasing with a team.'],
  ['presenting', 'Presenting', 'people', 'barclays', 'Presenting technical work to others.'],
  ['change', 'Change management', 'people', 'barclays', 'Planning releases so they land safely across environments.'],
  ['clients', 'Client work', 'people', 'zeura bots', 'Paid commissions, from brief to delivery.'],
];

export const nodes = [
  ...HUBS.map((h) => ({ ...h, kind: 'hub' })),
  ...PLACES.map((p) => ({ ...p })),
  ...SKILLS.map(([id, label, hub, used, text]) => ({ id, label, kind: 'skill', hub, text, used: used.split(' ').filter(Boolean) })),
];

export const byId = new Map(nodes.map((n) => [n.id, n]));

// spokes join a skill to its hub, routes join it to the places it was used
export const spokes = nodes.filter((n) => n.kind === 'skill').map((n) => ({ source: n.id, target: n.hub }));
export const routes = nodes.filter((n) => n.kind === 'skill').flatMap((n) => n.used.map((u) => ({ source: u, target: n.id })));

export function neighbours(id) {
  return [...spokes, ...routes]
    .filter((e) => e.source === id || e.target === id)
    .map((e) => byId.get(e.source === id ? e.target : e.source));
}
