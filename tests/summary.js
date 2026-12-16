import { writeFileSync, mkdirSync } from 'node:fs';
export default class Summary {
  results = [];
  onTestEnd(test, result) {
    this.results.push({ title: test.title, status: result.status, durationMs: result.duration });
  }
  onEnd({ status }) {
    mkdirSync('reports', { recursive: true });
    writeFileSync(
      'reports/e2e-summary.json',
      JSON.stringify(
        { runner: 'Playwright', browser: 'Chromium', status, tests: this.results },
        null,
        2,
      ),
    );
  }
}
