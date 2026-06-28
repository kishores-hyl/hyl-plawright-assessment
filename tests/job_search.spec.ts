import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';

test('Search jobs, extract Job IDs and save in notepad', async ({ page, context }) => {

  const searchKeyword = 'Playwright'; 

  await page.goto('https://www.hyland.com');

  await page.getByRole('link', { name: /careers/i }).click();

  const [careerPage] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: /join our team/i }).first().click()
  ]);

  await careerPage.waitForLoadState('domcontentloaded');

  const frame = careerPage.frameLocator('iframe[name="icims_content_iframe"]');

  const searchBox = frame.getByRole('textbox', {
    name: 'Start your job search here'
  });

  await searchBox.waitFor({ state: 'visible', timeout: 20000 });

  await searchBox.clear();
  await searchBox.fill(searchKeyword);

  await searchBox.press('Enter');

  await careerPage.waitForTimeout(7000);

  const jobCards = frame.locator('ul.iCIMS_JobsTable li.iCIMS_JobCardItem');

  const jobCount = await jobCards.count();

  console.log(`Search Keyword: ${searchKeyword}`);
  console.log(`Total job cards found: ${jobCount}`);

  const jobIds = [];

  for (let i = 0; i < jobCount; i++) {
    const jobCard = jobCards.nth(i);

    const jobIdLocator = jobCard.locator(
      'xpath=.//dt[normalize-space(.)="Job ID"]/following-sibling::dd[contains(@class,"iCIMS_JobHeaderData")][1]//span'
    );

    if (await jobIdLocator.count() > 0) {
      const jobId = await jobIdLocator.textContent();

      if (jobId && jobId.trim() !== '') {
        jobIds.push(jobId.trim());
      }
    }
  }

  const uniqueJobIds = [...new Set(jobIds)];

  console.log('Extracted Job IDs:');
  console.log(uniqueJobIds);

  let fileContent = '';

  const time = new Date().toLocaleString();

  if (uniqueJobIds.length > 0) {
    fileContent =
      `******** HYLAND JOB TRACKER ********\n\n` +
      `Search Term       : ${searchKeyword}\n` +
      `Execution Time    : ${time}\n\n` +
      `Jobs Found        : ${jobCount}\n` +
      `Unique IDs        : ${uniqueJobIds.length}\n\n` +
      `----------- JOB ID LIST -----------\n\n` +
      uniqueJobIds.map((id, index) => `${index + 1}) ${id}`).join('\n') +
      `\n\n***********************************`;
  } else {
    fileContent =
      `******** HYLAND JOB TRACKER ********\n\n` +
      `Search Term       : ${searchKeyword}\n` +
      `Execution Time    : ${time}\n\n` +
      `No job IDs found for the given search.\n\n` +
      `***********************************`;
  }

  const filePath = path.join(process.cwd(), `hyland_${searchKeyword}_job_ids.txt`);

  fs.writeFileSync(filePath, fileContent, 'utf-8');

  console.log(`Job IDs saved successfully at: ${filePath}`);

  exec(`notepad "${filePath}"`);

  expect(jobCount).toBeGreaterThanOrEqual(0);
});