import { sanitizeText, validateEmailPassword, validateImage, validateTodoInput } from '../src/lib/validation';

describe('validation', () => {
  it('sanitizes HTML and control characters', () => {
    expect(sanitizeText('  <script>alert(1)</script>hi\u0000 ')).toBe('alert(1)hi');
  });
  it('requires a title and caps length', () => {
    expect(validateTodoInput('   ')).toMatch(/required/);
    expect(validateTodoInput('x'.repeat(201))).toMatch(/200/);
    expect(validateTodoInput('ok', 'desc')).toBeNull();
  });
  it('only allows jpg/png/webp up to 5MB', () => {
    expect(validateImage('image/gif', 10)).toMatch(/Only/);
    expect(validateImage('image/png', 6 * 1024 * 1024)).toMatch(/5 MB/);
    expect(validateImage('image/webp', 1024)).toBeNull();
  });
  it('validates credentials', () => {
    expect(validateEmailPassword('nope', 'password1')).toMatch(/email/);
    expect(validateEmailPassword('a@b.co', 'short')).toMatch(/8/);
    expect(validateEmailPassword('a@b.co', 'longenough')).toBeNull();
  });
});
