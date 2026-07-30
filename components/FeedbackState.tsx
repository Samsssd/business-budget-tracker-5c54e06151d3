'use client';

import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-zinc-500">
      <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      <p className="mt-3 text-sm font-medium">{message}</p>
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 py-16 text-center">
      <AlertCircle className="h-10 w-10 text-red-400" />
      <p className="mt-3 text-sm font-medium text-red-700">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white py-16 text-center">
      <CheckCircle className="h-10 w-10 text-zinc-300" />
      <h3 className="mt-4 text-base font-semibold text-zinc-700">{title}</h3>
      {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

interface FeedbackStateProps {
  state: 'loading' | 'error' | 'empty' | 'success';
  loadingMessage?: string;
  errorMessage?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: { label: string; onClick: () => void };
  onRetry?: () => void;
  children?: React.ReactNode;
}

export function FeedbackState({
  state,
  loadingMessage,
  errorMessage = 'An unexpected error occurred.',
  emptyTitle = 'No data found.',
  emptyDescription,
  emptyAction,
  onRetry,
  children,
}: FeedbackStateProps) {
  if (state === 'loading') return <LoadingState message={loadingMessage} />;
  if (state === 'error') return <ErrorState message={errorMessage} onRetry={onRetry} />;
  if (state === 'empty') return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  return <>{children}</>;
}