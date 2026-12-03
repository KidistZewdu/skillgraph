import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowRight, Target } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { careerById } from '../data/careers'
import { SKILL_CATALOG } from '../data/skills'
import { computeProjectProgress } from '../lib/projectProgress'
import { Button } from '../components/ui/Button'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { SampleDataBanner } from '../components/ui/SampleDataBanner'
import { Badge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { ChartContainer } from '../components/ui/ChartContainer'

const CHART_COLORS = ['#6366f1', '#a855f7', '#c084fc', '#94a3b8']

export function Dashboard() {
  const { state, gap, taskProgress } = useApp()
  const career = state.targetCareer ? careerById.get(state.targetCareer) : null
  const projectProgress = computeProjectProgress(state.targetCareer, state.projectTracking)

  const projectPie =
    projectProgress.total > 0
      ? [
          { name: 'Not started', value: projectProgress.notStarted },
          { name: 'In progress', value: projectProgress.inProgress },
          { name: 'Completed', value: projectProgress.completed },
        ].filter((d) => d.value > 0)
      : []

  const categoryCounts = SKILL_CATALOG.reduce<Record<string, number>>((acc, skill) => {
    if (!state.userSkills.includes(skill.id)) return acc
    acc[skill.category] = (acc[skill.category] ?? 0) + 1
    return acc
  }, {})

  const barData = Object.entries(categoryCounts).map(([name, count]) => ({ name, count }))

  const gapPie =
    gap && gap.required.length > 0
      ? [
          { name: 'Matched', value: gap.matched.length },
          { name: 'Missing', value: gap.missing.length },
        ]
      : []

  return (
    <>
      <PageHeader
        title="Overview Dashboard"
        subtitle="Track skill coverage, roadmap progress, and your path toward your target role."
      />
      <SampleDataBanner />

      {!state.targetCareer || !career ? (
        <EmptyState
          icon={Target}
          title="Choose a target career"
          description="Select a role in Skills Assessment to unlock personalized gap analysis and roadmaps."
          action={
            <Link to="/skills">
              <Button>Go to Skills Assessment</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid min-w-0 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title="Career readiness" description={`Target: ${career.label}`} />
            <CardBody className="space-y-6">
              <ProgressBar value={gap?.coveragePercent ?? 0} label="Checklist coverage" />
              <ProgressBar value={taskProgress.percent} label="Learning roadmap completion" />
              <ProgressBar value={projectProgress.percentCompleted} label="Example projects completed" />
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat label="Skills selected" value={state.userSkills.length} />
                <Stat label="Matched skills" value={gap?.matched.length ?? 0} />
                <Stat label="Gaps remaining" value={gap?.missing.length ?? 0} />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat label="Projects (career)" value={projectProgress.total} />
                <Stat label="In progress" value={projectProgress.inProgress} />
                <Stat label="Completed" value={projectProgress.completed} />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Gap snapshot" />
            <CardBody className="p-2 sm:p-4">
              {gapPie.length === 0 ? (
                <p className="text-sm text-slate-500">Add skills to your checklist to see coverage.</p>
              ) : (
                <ChartContainer className="h-56 sm:h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={gapPie} dataKey="value" nameKey="name" innerRadius={40} outerRadius={68}>
                        {gapPie.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Portfolio project status" description="Tracked on Recommended Projects" />
            <CardBody className="p-2 sm:p-4">
              {projectPie.length === 0 ? (
                <p className="text-sm text-slate-500">No example projects for this career.</p>
              ) : (
                <ChartContainer className="h-56 sm:h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={projectPie} dataKey="value" nameKey="name" innerRadius={38} outerRadius={64}>
                        {projectPie.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title="Skills by category" description="Your current skill selections" />
            <CardBody className="p-2 sm:p-4">
              {barData.length === 0 ? (
                <p className="text-sm text-slate-500">No skills selected yet.</p>
              ) : (
                <ChartContainer className="h-64 sm:h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 4, right: 4, left: 4, bottom: barData.length > 3 ? 52 : 8 }}>
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10 }}
                        interval={0}
                        angle={barData.length > 2 ? -30 : 0}
                        textAnchor={barData.length > 2 ? 'end' : 'middle'}
                        height={barData.length > 2 ? 56 : 30}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={28} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Quick actions" />
            <CardBody className="space-y-3">
              <Link to="/gap-analysis" className="block">
                <Button variant="secondary" className="w-full">
                  View gap analysis <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/roadmap" className="block">
                <Button variant="secondary" className="w-full">
                  Continue roadmap
                </Button>
              </Link>
              <Link to="/projects" className="block">
                <Button variant="secondary" className="w-full">
                  Track projects
                </Button>
              </Link>
              {gap?.missing.slice(0, 4).map((s) => (
                <Badge key={s.id} tone="warning">
                  Gap: {s.name}
                </Badge>
              ))}
            </CardBody>
          </Card>
        </div>
      )}
    </>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-2xl font-semibold text-slate-900 dark:text-white">{value}</p>
    </div>
  )
}
