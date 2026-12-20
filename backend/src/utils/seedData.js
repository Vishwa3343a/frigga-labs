const DEMO_USER = {
  name: 'Vishwanath SRE',
  email: 'demo@cloudpulse.dev',
  password: 'Password123!',
  team: 'Cloud Reliability',
  role: 'sre_lead',
};

function buildSeedIncidents(ownerId, authorName) {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);

  return [
    {
      title: 'Elevated 502 errors on checkout-api after canary rollout',
      service: 'checkout-api',
      environment: 'production',
      severity: 'P1',
      status: 'investigating',
      summary:
        'Error rate spiked from 0.2% to 6.8% in ap-south-1 following deployment v2.14.0. Pod readiness probes intermittently time out.',
      rootCause:
        'Suspected connection pool exhaustion between checkout-api and primary PostgreSQL cluster.',
      resolution: '',
      tags: ['canary', '502', 'ap-south-1'],
      owner: ownerId,
      createdAt: minsAgo(48),
      updatedAt: minsAgo(12),
      timeline: [
        {
          type: 'created',
          message: 'Incident opened with severity P1 on checkout-api (production).',
          authorName,
          createdAt: minsAgo(48),
        },
        {
          type: 'status_change',
          message: 'Status changed from open to investigating.',
          authorName,
          createdAt: minsAgo(35),
        },
        {
          type: 'note',
          message: 'Traffic shifted back to stable replica set (80/20 split). Monitoring p99 latency.',
          authorName,
          createdAt: minsAgo(12),
        },
      ],
    },
    {
      title: 'Redis cache eviction spike on session-store',
      service: 'session-store',
      environment: 'production',
      severity: 'P2',
      status: 'mitigated',
      summary:
        'Evicted keys exceeded 15,000/min causing brief authentication latency increase across web clients.',
      rootCause: 'Missing TTL on temporary rate-limit keys created by new gateway rule.',
      resolution: 'Applied TTL patch via config reload and scaled memory tier from 4 GB to 8 GB.',
      tags: ['redis', 'memory', 'auth'],
      owner: ownerId,
      createdAt: minsAgo(210),
      updatedAt: minsAgo(45),
      timeline: [
        {
          type: 'created',
          message: 'Incident opened with severity P2 on session-store (production).',
          authorName,
          createdAt: minsAgo(210),
        },
        {
          type: 'status_change',
          message: 'Status changed from open to mitigated.',
          authorName,
          createdAt: minsAgo(45),
        },
      ],
    },
    {
      title: 'CI/CD runner disk pressure warning on build-cluster',
      service: 'build-cluster',
      environment: 'staging',
      severity: 'P3',
      status: 'open',
      summary: 'Two self-hosted runners reported >88% disk usage from stale Docker layer caches.',
      rootCause: '',
      resolution: '',
      tags: ['ci-cd', 'docker', 'disk'],
      owner: ownerId,
      createdAt: minsAgo(95),
      updatedAt: minsAgo(95),
      timeline: [
        {
          type: 'created',
          message: 'Incident opened with severity P3 on build-cluster (staging).',
          authorName,
          createdAt: minsAgo(95),
        },
      ],
    },
    {
      title: 'TLS certificate renewal alert on api-gateway',
      service: 'api-gateway',
      environment: 'production',
      severity: 'P2',
      status: 'resolved',
      summary: 'cert-manager failed DNS-01 challenge due to stale IAM policy on Route53 hosted zone.',
      rootCause: 'Least-privilege policy update accidentally removed route53:ChangeResourceRecordSets.',
      resolution: 'Restored scoped IAM permission and verified certificate renewal succeeded (valid 90 days).',
      tags: ['tls', 'cert-manager', 'iam'],
      owner: ownerId,
      createdAt: minsAgo(1500),
      resolvedAt: minsAgo(1430),
      updatedAt: minsAgo(1430),
      timeline: [
        {
          type: 'created',
          message: 'Incident opened with severity P2 on api-gateway (production).',
          authorName,
          createdAt: minsAgo(1500),
        },
        {
          type: 'resolution',
          message: 'Status changed from investigating to resolved.',
          authorName,
          createdAt: minsAgo(1430),
        },
      ],
    },
    {
      title: 'Webhook delivery delays to partner endpoints',
      service: 'notification-worker',
      environment: 'production',
      severity: 'P4',
      status: 'resolved',
      summary: 'Queue lag reached 4 minutes during nightly digest batch processing.',
      rootCause: 'Worker concurrency cap set to 4 during batch spike.',
      resolution: 'Increased worker HPA max replicas from 6 to 12 and cleared backlog.',
      tags: ['queue', 'hpa', 'webhooks'],
      owner: ownerId,
      createdAt: minsAgo(3200),
      resolvedAt: minsAgo(3155),
      updatedAt: minsAgo(3155),
      timeline: [
        {
          type: 'created',
          message: 'Incident opened with severity P4 on notification-worker (production).',
          authorName,
          createdAt: minsAgo(3200),
        },
        {
          type: 'resolution',
          message: 'Status changed from open to resolved.',
          authorName,
          createdAt: minsAgo(3155),
        },
      ],
    },
  ];
}

function buildSeedRunbooks(ownerId) {
  return [
    {
      title: 'Rollback Canary & Inspect 502 Errors',
      service: 'checkout-api',
      severity: 'P1',
      triggerCondition: 'HTTP 5xx rate > 2% for 5 consecutive minutes on checkout-api',
      description:
        'Standard procedure to halt a degraded canary release, collect pod diagnostics, and restore stable traffic routing.',
      tags: ['kubernetes', 'rollback', '502'],
      owner: ownerId,
      steps: [
        {
          order: 1,
          title: 'Confirm failing pod logs and restart counts',
          command: 'kubectl logs -l app=checkout-api,track=canary --tail=100 -n prod',
          notes: 'Look for DB connection timeout or OOMKilled events.',
        },
        {
          order: 2,
          title: 'Shift 100% traffic back to stable deployment',
          command: 'kubectl rollout undo deployment/checkout-api-canary -n prod',
          notes: 'Wait until readiness probes report healthy before proceeding.',
        },
        {
          order: 3,
          title: 'Verify error rate drops below 0.5%',
          command: 'kubectl get pods -l app=checkout-api -n prod',
          notes: 'Post status update to incident timeline and notify stakeholders.',
        },
      ],
    },
    {
      title: 'Redis Memory Pressure & Eviction Mitigation',
      service: 'session-store',
      severity: 'P2',
      triggerCondition: 'evicted_keys_per_sec > 200 or memory usage > 85%',
      description:
        'Diagnose key growth patterns, verify TTL hygiene, and safely scale session-store memory.',
      tags: ['redis', 'cache', 'ttl'],
      owner: ownerId,
      steps: [
        {
          order: 1,
          title: 'Check memory stats and eviction counter',
          command: 'redis-cli INFO memory && redis-cli INFO stats | grep evicted_keys',
          notes: 'Capture baseline numbers in the incident note.',
        },
        {
          order: 2,
          title: 'Sample largest key prefixes',
          command: 'redis-cli --bigkeys --no-auth-warning',
          notes: 'Avoid running KEYS * on production primaries.',
        },
        {
          order: 3,
          title: 'Confirm TTL enforcement after patch',
          command: 'redis-cli TTL rate_limit:sample',
          notes: 'Expected positive integer TTL in seconds.',
        },
      ],
    },
    {
      title: 'Prune Self-Hosted CI Runner Docker Cache',
      service: 'build-cluster',
      severity: 'P3',
      triggerCondition: 'Runner root disk usage >= 85%',
      description: 'Safely reclaim disk space on self-hosted CI runners without interrupting active jobs.',
      tags: ['docker', 'disk', 'ci-cd'],
      owner: ownerId,
      steps: [
        {
          order: 1,
          title: 'Inspect Docker disk footprint',
          command: 'docker system df',
          notes: 'Identify unused images and build cache size.',
        },
        {
          order: 2,
          title: 'Remove unused build cache older than 48h',
          command: 'docker builder prune --filter "until=48h" -f',
          notes: 'Confirm disk usage drops below 65%.',
        },
      ],
    },
  ];
}

module.exports = {
  DEMO_USER,
  buildSeedIncidents,
  buildSeedRunbooks,
};

