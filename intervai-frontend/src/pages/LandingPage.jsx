import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  Code2,
  FileText,
  Mic,
  ShieldCheck,
} from 'lucide-react';

import { useAuth } from '../context/authContext';
import InterviewJourneySection from '../components/InterviewJourneySection';

const FEATURES = [
  {
    icon: FileText,
    title: 'Resume-based preparation',
    description:
      'Use your skills, experience and projects as context for interview questions.',
  },
  {
    icon: Mic,
    title: 'Voice interviews',
    description:
      'Answer questions aloud and review your recorded responses and transcripts.',
  },
  {
    icon: Code2,
    title: 'Coding assessments',
    description:
      'Solve programming problems and review execution results and code feedback.',
  },
];

const DIMENSIONS = [
  'Technical accuracy',
  'Problem solving',
  'Answer structure',
  'Real-world knowledge',
];

function Header({ authenticated }) {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Link
          to="/"
          className="text-lg font-semibold tracking-tight text-slate-950"
          aria-label="IntervAI home"
        >
          Interv<span className="text-indigo-700">AI</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-7 md:flex"
        >
          <a
            href="#journey"
            className="text-sm text-slate-600 transition-colors hover:text-slate-950"
          >
            How it works
          </a>

          <a
            href="#feedback"
            className="text-sm text-slate-600 transition-colors hover:text-slate-950"
          >
            Feedback
          </a>

          <a
            href="#voice-practice"
            className="text-sm text-slate-600 transition-colors hover:text-slate-950"
          >
            Voice practice
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {authenticated ? (
            <Link
              to="/dashboard"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-700"
            >
              Dashboard
              <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden text-sm font-medium text-slate-700 transition-colors hover:text-indigo-700 sm:inline-flex"
              >
                Sign in
              </Link>

              <Link
                to="/register"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-700"
              >
                Get started
                <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function ProductPreview() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.05)] sm:p-7">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Interview workspace
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            Sample assessment
          </p>
        </div>

        <span className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600">
          Example
        </span>
      </div>

      <div className="py-6">
        <p className="text-xs font-medium text-indigo-700">
          Interview question
        </p>

        <h2 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-slate-950 sm:text-2xl">
          Tell me about a technical problem you solved and how you approached it
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          Explain the situation, your decisions and the outcome. Use a real
          example from your experience.
        </p>
      </div>

      <div className="border-t border-slate-100 pt-5">
        <p className="text-xs font-medium text-slate-500">
          Feedback dimensions
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {DIMENSIONS.map((dimension) => (
            <div
              key={dimension}
              className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-3"
            >
              <Check
                size={15}
                strokeWidth={2}
                className="shrink-0 text-indigo-700"
              />
              <span className="text-xs font-medium text-slate-700">
                {dimension}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-500">
          Interview practice and review
        </span>

        <span className="text-xs font-medium text-slate-700">
          IntervAI
        </span>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
        <Icon size={19} strokeWidth={1.7} />
      </div>

      <h3 className="mt-4 text-base font-semibold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-600">
        {description}
      </p>
    </article>
  );
}

function FeedbackSection() {
  return (
    <section
      id="feedback"
      className="scroll-mt-20 border-y border-slate-200 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div>
          <p className="text-sm font-medium text-indigo-700">
            Review your performance
          </p>

          <h2 className="mt-3 max-w-lg text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Understand your answers, not just your score
          </h2>

          <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
            Review structured feedback after an interview. Understand what
            worked in your answer and where you need more practice.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-7">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700">
              <BarChart3 size={19} />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900">
                Assessment breakdown
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Dimensions used to review interview answers
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {DIMENSIONS.map((dimension, index) => (
              <div
                key={dimension}
                className="flex items-center justify-between gap-3 py-4"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-xs tabular-nums text-slate-400">
                    0{index + 1}
                  </span>

                  <span className="text-sm font-medium text-slate-800">
                    {dimension}
                  </span>
                </div>

                <span className="text-xs text-slate-500">
                  Feedback
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function VoicePracticeSection() {
  return (
    <section
      id="voice-practice"
      className="scroll-mt-20 py-20 sm:py-24"
    >
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div>
          <p className="text-sm font-medium text-indigo-700">
            Spoken interview practice
          </p>

          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Practice speaking through your answers
          </h2>

          <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
            Respond to interview questions using your microphone. Review
            the resulting transcript and feedback to improve how you
            communicate your ideas.
          </p>

          <Link
            to="/setup"
            className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 transition-colors hover:text-indigo-900"
          >
            Start interview practice
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <Mic size={20} />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900">
                Voice interview
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Example response workflow
              </p>
            </div>
          </div>

          <div className="space-y-4 py-6">
            {[
              {
                number: '01',
                title: 'Listen to the question',
                description: 'Understand the interview prompt',
              },
              {
                number: '02',
                title: 'Record your response',
                description: 'Explain your answer in your own words',
              },
              {
                number: '03',
                title: 'Review the transcript',
                description: 'Read the transcription and feedback',
              },
            ].map((item) => (
              <div
                key={item.number}
                className="flex items-start gap-4"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-xs font-medium tabular-nums text-slate-600">
                  {item.number}
                </span>

                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ReportSection() {
  const reportItems = [
    {
      icon: FileText,
      title: 'Interview transcript',
      description: 'Review questions and recorded answers',
    },
    {
      icon: BarChart3,
      title: 'Performance feedback',
      description: 'Review your assessment dimensions',
    },
    {
      icon: Code2,
      title: 'Coding results',
      description: 'Review submissions and coding evaluation',
    },
    {
      icon: ShieldCheck,
      title: 'Integrity information',
      description: 'Review recorded assessment events',
    },
  ];

  return (
    <section className="border-y border-slate-200 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-indigo-700">
            After the interview
          </p>

          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Keep a record of your preparation
          </h2>

          <p className="mt-4 text-base leading-7 text-slate-600">
            Return to your interview results, review previous answers and
            identify the areas you want to practise again.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reportItems.map((item) => (
            <FeatureCard
              key={item.title}
              icon={item.icon}
              title={item.title}
              description={item.description}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const authenticated = Boolean(user);
  const primaryPath = authenticated ? '/setup' : '/register';

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAFAFA] text-slate-900">
      <Header authenticated={authenticated} />

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-16 sm:px-8 sm:pb-24 sm:pt-24 lg:pt-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-700" />
                Interview preparation workspace
              </p>

              <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-slate-950 sm:text-5xl lg:text-[58px]">
                Practice for the interview, not the script
              </h1>

              <p className="mt-6 max-w-lg text-base leading-7 text-slate-600 sm:text-lg">
                Prepare with resume-based questions, spoken interview
                practice, coding assessments and structured performance
                feedback.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={primaryPath}
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-indigo-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
                >
                  Start practicing
                  <ArrowRight size={16} />
                </Link>

                {!authenticated && (
                  <Link
                    to="/login"
                    className="inline-flex h-12 items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    Sign in
                  </Link>
                )}
              </div>

              <p className="mt-6 text-xs text-slate-500">
                Resume practice · Voice interviews · Coding assessments
              </p>
            </div>

            <div className="min-w-0">
              <ProductPreview />
            </div>
          </div>
        </section>

        {/* Feature summary */}
        <section className="border-y border-slate-200 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {FEATURES.map((feature) => (
                <FeatureCard
                  key={feature.title}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                />
              ))}
            </div>
          </div>
        </section>

        <InterviewJourneySection />

        <FeedbackSection />

        <VoicePracticeSection />

        <ReportSection />

        {/* Closing action */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-8 rounded-xl border border-slate-200 bg-slate-100 p-7 sm:p-10 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                  Make your next interview count
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                  Start a practice session and work on the areas that
                  matter to your preparation.
                </p>
              </div>

              <Link
                to={primaryPath}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
              >
                Start practicing
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center">
          <Link
            to="/"
            className="text-base font-semibold tracking-tight text-slate-950"
          >
            Interv<span className="text-indigo-700">AI</span>
          </Link>

          <div className="flex flex-wrap items-center gap-5 text-sm text-slate-600">
            <a href="#journey" className="hover:text-slate-950">
              How it works
            </a>
            <Link to="/login" className="hover:text-slate-950">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-slate-950">
              Register
            </Link>
          </div>

          <p className="text-xs text-slate-500">
            © 2026 IntervAI
          </p>
        </div>
      </footer>
    </div>
  );
}
