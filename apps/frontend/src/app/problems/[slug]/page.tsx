'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { problemService } from '@/services/problemService';
import { submissionService } from '@/services/submissionService';
import CodeEditor from '@/components/CodeEditor';
import SubmissionStatus from '@/components/SubmissionStatus';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';

export default function ProblemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { toast } = useToast();

  const [problem, setProblem] = useState<any>(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('PYTHON');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [latestSubmission, setLatestSubmission] = useState<any>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    loadProblem();
  }, [params.slug]);

  useEffect(() => {
    if (problem && problem.starterCode) {
      setCode(problem.starterCode[language.toLowerCase()] || '');
    }
  }, [language, problem]);

  const loadProblem = async () => {
    setLoading(true);
    try {
      const data = await problemService.getBySlug(params.slug as string);
      setProblem(data);
      setCode(data.starterCode[language.toLowerCase()] || '');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load problem',
      });
      router.push('/problems');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!code.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please write some code first',
      });
      return;
    }

    setSubmitting(true);
    try {
      const submission = await submissionService.submit({
        problemId: problem.id,
        code,
        language,
      });

      setLatestSubmission(submission);

      toast({
        title: 'Submitted!',
        description: 'Your code is being executed...',
      });

      // Poll for result
      pollSubmissionStatus(submission.id);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Submission failed',
        description: error.response?.data?.message || 'Please try again',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pollSubmissionStatus = async (submissionId: string) => {
    const interval = setInterval(async () => {
      try {
        const updated = await submissionService.getOne(submissionId);
        setLatestSubmission(updated);

        if (updated.status !== 'PENDING' && updated.status !== 'RUNNING') {
          clearInterval(interval);

          if (updated.status === 'ACCEPTED') {
            toast({
              title: 'Accepted! 🎉',
              description: `All test cases passed in ${updated.runtime}ms`,
            });
          } else {
            toast({
              variant: 'destructive',
              title: 'Not Accepted',
              description: updated.errorMsg || 'Some test cases failed',
            });
          }
        }
      } catch (error) {
        clearInterval(interval);
      }
    }, 1000);

    // Stop after 30 seconds
    setTimeout(() => clearInterval(interval), 30000);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'EASY':
        return 'bg-green-100 text-green-800';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800';
      case 'HARD':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!problem) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Button variant="ghost" onClick={() => router.push('/problems')}>
              ← Back to Problems
            </Button>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{user?.username}</span>
            </div>
          </div>
        </div>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 h-[calc(100vh-4rem)]">
        {/* Left Panel - Problem Description */}
        <div className="overflow-y-auto p-6 bg-white border-r">
          <div className="mb-4">
            <h1 className="text-2xl font-bold mb-2">{problem.title}</h1>
            <div className="flex gap-2">
              <Badge className={getDifficultyColor(problem.difficulty)}>
                {problem.difficulty}
              </Badge>
              {problem.category.map((cat: string) => (
                <Badge key={cat} variant="outline">
                  {cat}
                </Badge>
              ))}
            </div>
          </div>

          <div className="prose max-w-none">
            <div className="whitespace-pre-wrap">{problem.description}</div>

            <h3 className="text-lg font-semibold mt-6">Examples</h3>
            {Object.entries(problem.examples).map(([key, example]: [string, any]) => (
              <Card key={key} className="mt-3">
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div>
                      <strong>Input:</strong>
                      <pre className="mt-1 p-2 bg-gray-50 rounded text-sm">
                        {JSON.stringify(example.input, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <strong>Output:</strong>
                      <pre className="mt-1 p-2 bg-gray-50 rounded text-sm">
                        {JSON.stringify(example.output, null, 2)}
                      </pre>
                    </div>
                    {example.explanation && (
                      <div>
                        <strong>Explanation:</strong> {example.explanation}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}

            {problem.constraints && (
              <>
                <h3 className="text-lg font-semibold mt-6">Constraints</h3>
                <p className="text-sm text-gray-700">{problem.constraints}</p>
              </>
            )}

            {problem.hints && problem.hints.length > 0 && (
              <>
                <h3 className="text-lg font-semibold mt-6">Hints</h3>
                <ul className="list-disc pl-5">
                  {problem.hints.map((hint: string, index: number) => (
                    <li key={index} className="text-sm text-gray-700">
                      {hint}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        {/* Right Panel - Code Editor */}
        <div className="flex flex-col">
          <div className="p-4 bg-white border-b flex items-center justify-between">
            <select
              className="px-4 py-2 border rounded-md"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="PYTHON">Python</option>
              <option value="JAVASCRIPT">JavaScript</option>
              <option value="JAVA">Java</option>
              <option value="CPP">C++</option>
            </select>

            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Code'}
            </Button>
          </div>

          <div className="flex-1 overflow-hidden">
            <CodeEditor
              value={code}
              onChange={setCode}
              language={language}
              height="100%"
            />
          </div>

          {latestSubmission && (
            <div className="p-4 bg-white border-t max-h-64 overflow-y-auto">
              <h3 className="font-semibold mb-3">Latest Submission</h3>
              <SubmissionStatus submission={latestSubmission} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}