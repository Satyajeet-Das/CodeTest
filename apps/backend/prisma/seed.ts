import { PrismaClient, Difficulty, Language } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';
import 'dotenv/config';

const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool as any);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      username: 'admin',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Create sample problems
  const twoSumProblem = await prisma.problem.upsert({
    where: { slug: 'two-sum' },
    update: {},
    create: {
      slug: 'two-sum',
      title: 'Two Sum',
      description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

You can return the answer in any order.`,
      difficulty: Difficulty.EASY,
      category: ['Array', 'Hash Table'],
      tags: ['array', 'hash-table', 'easy'],
      examples: {
        example1: {
          input: { nums: [2, 7, 11, 15], target: 9 },
          output: [0, 1],
          explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].',
        },
        example2: {
          input: { nums: [3, 2, 4], target: 6 },
          output: [1, 2],
        },
      },
      constraints: '2 <= nums.length <= 10^4',
      hints: ['Use a hash map to store complements'],
      starterCode: {
        python: `def twoSum(nums, target):
    # Write your code here
    pass`,
        javascript: `function twoSum(nums, target) {
    // Write your code here
}`,
        java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your code here
    }
}`,
      },
    },
  });

  // Add test cases for Two Sum
  await prisma.testCase.createMany({
    data: [
      {
        problemId: twoSumProblem.id,
        input: { nums: [2, 7, 11, 15], target: 9 },
        output: [0, 1],
        isHidden: false,
      },
      {
        problemId: twoSumProblem.id,
        input: { nums: [3, 2, 4], target: 6 },
        output: [1, 2],
        isHidden: false,
      },
      {
        problemId: twoSumProblem.id,
        input: { nums: [3, 3], target: 6 },
        output: [0, 1],
        isHidden: true,
      },
    ],
  });

  console.log('✅ Two Sum problem created');

  // Reverse String problem
  const reverseStringProblem = await prisma.problem.upsert({
    where: { slug: 'reverse-string' },
    update: {},
    create: {
      slug: 'reverse-string',
      title: 'Reverse String',
      description: `Write a function that reverses a string. The input string is given as an array of characters s.

You must do this by modifying the input array in-place with O(1) extra memory.`,
      difficulty: Difficulty.EASY,
      category: ['String', 'Two Pointers'],
      tags: ['string', 'two-pointers'],
      examples: {
        example1: {
          input: { s: ['h', 'e', 'l', 'l', 'o'] },
          output: ['o', 'l', 'l', 'e', 'h'],
        },
        example2: {
          input: { s: ['H', 'a', 'n', 'n', 'a', 'h'] },
          output: ['h', 'a', 'n', 'n', 'a', 'H'],
        },
      },
      constraints: '1 <= s.length <= 10^5',
      hints: ['Use two pointers approach'],
      starterCode: {
        python: `def reverseString(s):
    # Write your code here
    pass`,
        javascript: `function reverseString(s) {
    // Write your code here
}`,
      },
    },
  });

  await prisma.testCase.createMany({
    data: [
      {
        problemId: reverseStringProblem.id,
        input: { s: ['h', 'e', 'l', 'l', 'o'] },
        output: ['o', 'l', 'l', 'e', 'h'],
        isHidden: false,
      },
      {
        problemId: reverseStringProblem.id,
        input: { s: ['H', 'a', 'n', 'n', 'a', 'h'] },
        output: ['h', 'a', 'n', 'n', 'a', 'H'],
        isHidden: false,
      },
    ],
  });

  console.log('✅ Reverse String problem created');

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });