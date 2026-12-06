import test from 'node:test';
import assert from 'node:assert/strict';
import { findInstagramFiles, parseInstagramJson, uniqueSorted } from '../lib/instagram.mjs';

test('parses Instagram followers array and removes duplicates case-insensitively', () => {
  const input = [
    { title: 'alice', string_list_data: [{ value: 'alice', href: 'https://www.instagram.com/alice/' }] },
    { title: 'ALICE', string_list_data: [{ value: 'ALICE' }] },
    { title: 'bob', string_list_data: [{ value: 'bob' }] }
  ];
  assert.deepEqual(parseInstagramJson(input), ['alice', 'bob']);
});

test('parses following export nested under relationships_following', () => {
  const input = { relationships_following: [
    { title: 'first_user', string_list_data: [{ value: 'first_user' }] },
    { title: 'second.user', string_list_data: [{ value: 'second.user' }] }
  ] };
  assert.deepEqual(parseInstagramJson(input), ['first_user', 'second.user']);
});

test('extracts usernames from profile links when value is missing', () => {
  assert.deepEqual(parseInstagramJson([{ string_list_data: [{ href: 'https://www.instagram.com/link_user/' }] }]), ['link_user']);
});

test('finds all split followers files in nested folders', () => {
  const files = {
    'connections/followers_and_following/followers_1.json': {},
    'connections/followers_and_following/followers_2.json': {},
    'connections/followers_and_following/followers_3.json': {},
    'connections/followers_and_following/following.json': {},
    'media/posts_1.json': {}
  };
  assert.deepEqual(findInstagramFiles(files), {
    followers: [
      'connections/followers_and_following/followers_1.json',
      'connections/followers_and_following/followers_2.json',
      'connections/followers_and_following/followers_3.json'
    ],
    following: ['connections/followers_and_following/following.json']
  });
});

test('normalizes duplicate usernames while retaining first display spelling', () => {
  assert.deepEqual(uniqueSorted(['@SomeUser', 'someuser', ' other_user ']), ['other_user', 'SomeUser']);
});
