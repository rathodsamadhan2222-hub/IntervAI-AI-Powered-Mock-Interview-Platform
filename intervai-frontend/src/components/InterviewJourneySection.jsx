import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  Code2,
  FileText,
  MessageSquare,
  ShieldCheck,
  Upload,
} from 'lucide-react';

const STEPS = [
  {
    id: 'resume',
    number: '01',
    label: 'Resume upload',
    icon: Upload,
    title: 'Start with your experience',
    description:
      'Upload your resume to provide context for interview preparation.',
    previewTitle: 'Resume information',
    previewDescription:
      'The resume workflow extracts information that can be used for interview preparation.',
    items: [
      'Education and experience',
      'Technical skills',
      'Projects and achievements',
    ],
  },
  {
    id: 'analysis',
    number: '02',
    label: 'Resume analysis',
    icon: FileText,
    title: 'Review your technical profile',
    description:
      'Identify the skills, projects and experience that can guide your interview questions.',
    previewTitle: 'Profile sections',
    previewDescription:
      'Your extracted information is organised into useful sections.',
    items: [
      'Technical skills',
      'Project experience',
      'Relevant technologies',
    ],
  },
  {
    id: 'questions',
    number: '03',
    label: 'Interview questions',
    icon: MessageSquare,
    title: 'Prepare with interview questions',
    description:
      'Practise questions based on your selected interview domain and available resume context.',
    previewTitle: 'Example question',
    previewDescription:
      'Explain a technical decision you made in one of your projects. What alternatives did you consider?',
    items: [
      'Explain your approach',
      'Discuss trade-offs',
      'Describe the outcome',
    ],
  },
  {
    id: 'coding',
    number: '04',
    label: 'Coding assessment',
    icon: Code2,
    title: 'Work through coding problems',
    description:
      'Solve programming questions, run your code and submit solutions for evaluation.',
    previewTitle: 'Coding workflow',
    previewDescription:
      'Work through a problem in the coding workspace.',
    items: [
      'Read the problem statement',
      'Run against test cases',
      'Review submission results',
    ],
  },
  {
    id: 'evaluation',
    number: '05',
    label: 'Answer evaluation',
    icon: BarChart3,
    title: 'Understand your interview performance',
    description:
      'Review feedback across multiple dimensions rather than relying on a single score.',
    previewTitle: 'Feedback dimensions',
    previewDescription:
      'Your answer evaluation includes the following assessment areas.',
    items: [
      'Technical accuracy',
      'Communication and confidence',
      'Relevance and structure',
    ],
  },
  {
    id: 'integrity',
    number: '06',
    label: 'Integrity monitoring',
    icon: ShieldCheck,
    title: 'Keep track of assessment integrity',
    description:
      'The assessment can record relevant monitoring events during an interview session.',
    previewTitle: 'Monitoring areas',
    previewDescription:
      'Monitoring information can be reviewed as part of the assessment.',
    items: [
      'Camera and face detection',
      'Tab activity',
      'Session integrity events',
    ],
  },
  {
    id: 'report',
    number: '07',
    label: 'Interview report',
    icon: FileText,
    title: 'Review your completed session',
    description:
      'Return to your interview summary, transcripts, scores and coding results.',
    previewTitle: 'Report contents',
    previewDescription:
      'Your results bring together the information from your practice session.',
    items: [
      'Interview summary',
      'Answer transcript and feedback',
      'Coding and integrity results',
    ],
  },
];

export default function InterviewJourneySection() {
  const [activeIndex, setActiveIndex] = useState(0);

  const activeStep = STEPS[activeIndex];
  const ActiveIcon = activeStep.icon;

  const previous = () => {
    setActiveIndex((current) => Math.max(0, current - 1));
  };

  const next = () => {
    setActiveIndex((current) =>
      Math.min(STEPS.length - 1, current + 1)
    );
  };

  return (
    <section
      id="journey"
      className="scroll-mt-16 border-y border-slate-200 bg-[#F7F8FA] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-indigo-700">
            How it works
          </p>

          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            From preparation to interview feedback
          </h2>

          <p className="mt-4 text-base leading-7 text-slate-600">
            Follow the stages of an IntervAI practice session, from
            resume context to reviewing the completed assessment.
          </p>
        </div>

        {/* Step navigation */}
        <div
          className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7"
          aria-label="Interview stages"
        >
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const selected = index === activeIndex;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-pressed={selected}
                className={`flex min-h-[76px] items-center gap-2 rounded-lg border px-3 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
                  selected
                    ? 'border-indigo-700 bg-white text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                    selected
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Icon size={16} strokeWidth={1.7} />
                </div>

                <div className="min-w-0">
                  <span className="block text-[10px] tabular-nums text-slate-400">
                    {step.number}
                  </span>

                  <span className="mt-0.5 block text-xs font-medium leading-4">
                    {step.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected stage */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <p className="text-xs font-medium text-indigo-700">
              Stage {activeStep.number} of 07
            </p>

            <h3 className="mt-4 text-2xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-3xl">
              {activeStep.title}
            </h3>

            <p className="mt-4 text-sm leading-7 text-slate-600">
              {activeStep.description}
            </p>

            <Link
              to="/register"
              className="mt-7 inline-flex items-center gap-2 self-start text-sm font-semibold text-indigo-700 transition-colors hover:text-indigo-900"
            >
              Try interview practice
              <ArrowRight size={16} />
            </Link>

            <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={previous}
                disabled={activeIndex === 0}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft size={15} />
                Previous
              </button>

              <button
                type="button"
                onClick={next}
                disabled={activeIndex === STEPS.length - 1}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* Product workflow preview */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Workflow overview
                </p>

                <h4 className="mt-1 text-base font-semibold text-slate-950">
                  {activeStep.previewTitle}
                </h4>
              </div>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <ActiveIcon size={20} strokeWidth={1.6} />
              </div>
            </div>

            <p className="mt-6 text-sm leading-6 text-slate-600">
              {activeStep.previewDescription}
            </p>

            <div className="mt-6 space-y-3">
              {activeStep.items.map((item, index) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 px-4 py-4"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-xs font-medium tabular-nums text-slate-500">
                    {index + 1}
                  </span>

                  <span className="text-sm font-medium text-slate-800">
                    {item}
                  </span>

                  <Check
                    size={15}
                    className="ml-auto shrink-0 text-indigo-700"
                  />
                </div>
              ))}
            </div>

            <div className="mt-7 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Interview preparation workflow
                </span>

                <span className="text-xs font-medium tabular-nums text-slate-700">
                  {activeStep.number} / 07
                </span>
              </div>

              <div
                className="mt-3 flex gap-1.5"
                aria-hidden="true"
              >
                {STEPS.map((step, index) => (
                  <div
                    key={step.id}
                    className={`h-1 flex-1 rounded-full ${
                      index <= activeIndex
                        ? 'bg-indigo-700'
                        : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
