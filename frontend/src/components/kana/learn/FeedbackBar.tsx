import { CheckCircle2, XCircle } from 'lucide-react';
import type { SessionFeedback } from '../../../lib/kanaLesson/types';

interface FeedbackBarProps {
  feedback: SessionFeedback;
  onContinue: () => void;
}

export function FeedbackBar({ feedback, onContinue }: FeedbackBarProps) {
  return (
    <div
      role="status"
      className={`fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg ${
        feedback.correct
          ? 'border-jade/30 bg-jade-soft text-jade'
          : 'border-vermilion/30 bg-vermilion-soft text-vermilion'
      }`}
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          {feedback.correct ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <div className="space-y-0.5 text-sm">
            <p className="font-bold">{feedback.message}</p>
            {feedback.correctAnswer && (
              <p className="text-xs font-medium text-ink">
                Đáp án đúng: <span className="font-jp font-bold">{feedback.correctAnswer}</span>
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className={`w-full shrink-0 rounded-2xl px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto ${
            feedback.correct ? 'bg-jade' : 'bg-vermilion'
          }`}
        >
          Tiếp tục
        </button>
      </div>
    </div>
  );
}
