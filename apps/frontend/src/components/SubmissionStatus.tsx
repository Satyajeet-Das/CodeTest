'use client';

interface SubmissionStatusProps {
  submission: any;
}

export default function SubmissionStatus({ submission }: SubmissionStatusProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return 'text-green-600 bg-green-50';
      case 'WRONG_ANSWER':
        return 'text-red-600 bg-red-50';
      case 'TIME_LIMIT_EXCEEDED':
      case 'MEMORY_LIMIT_EXCEEDED':
        return 'text-orange-600 bg-orange-50';
      case 'RUNTIME_ERROR':
      case 'COMPILATION_ERROR':
        return 'text-red-600 bg-red-50';
      case 'PENDING':
      case 'RUNNING':
        return 'text-blue-600 bg-blue-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, ' ');
  };

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Status:</span>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(submission.status)}`}>
          {formatStatus(submission.status)}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <span className="font-semibold">Test Cases:</span>
        <span>
          {submission.testsPassed} / {submission.testsTotal} passed
        </span>
      </div>

      {submission.runtime && (
        <div className="flex items-center justify-between">
          <span className="font-semibold">Runtime:</span>
          <span>{submission.runtime} ms</span>
        </div>
      )}

      {submission.memory && (
        <div className="flex items-center justify-between">
          <span className="font-semibold">Memory:</span>
          <span>{submission.memory} KB</span>
        </div>
      )}

      {submission.errorMsg && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded">
          <p className="text-sm text-red-800 font-mono">{submission.errorMsg}</p>
        </div>
      )}
    </div>
  );
}