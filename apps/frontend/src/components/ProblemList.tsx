'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { problemService } from '@/services/problemService';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function ProblemList() {
  const [problems, setProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    difficulty: '',
    category: '',
    page: 1,
  });

  useEffect(() => {
    loadProblems();
  }, [filter]);

  const loadProblems = async () => {
    setLoading(true);
    try {
      const data = await problemService.getAll(filter);
      setProblems(data.data);
    } catch (error) {
      console.error('Failed to load problems:', error);
    } finally {
      setLoading(false);
    }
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
    return <div className="text-center py-8">Loading problems...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-4 mb-6">
        <select
          className="px-4 py-2 border rounded-md"
          value={filter.difficulty}
          onChange={(e) => setFilter({ ...filter, difficulty: e.target.value })}
        >
          <option value="">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>
      </div>

      <div className="space-y-3">
        {problems.map((problem) => (
          <Card key={problem.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <Link
                    href={`/problems/${problem.slug}`}
                    className="text-lg font-semibold hover:text-blue-600"
                  >
                    {problem.title}
                  </Link>
                  <div className="flex gap-2 mt-2">
                    <Badge className={getDifficultyColor(problem.difficulty)}>
                      {problem.difficulty}
                    </Badge>
                    {problem.category.slice(0, 2).map((cat: string) => (
                      <Badge key={cat} variant="outline">
                        {cat}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-600">
                    Acceptance: {problem.acceptance.toFixed(1)}%
                  </div>
                  <Link href={`/problems/${problem.slug}`}>
                    <Button size="sm" className="mt-2">
                      Solve
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}