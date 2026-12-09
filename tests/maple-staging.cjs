const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {HOSPITAL_STORY_STATES:states}=require('../src/lib/hospital-story.ts');
(async()=>{
  await fs.mkdir('maple-evidence',{recursive:true});
  const browser=await chromium.launch({args:['--no-sandbox','--disable-webgl']});
  try {
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'});
      for(let i=0;i<19;i++){
        await page.goto(process.env.APP_URL+'#case?beat='+(i+1));
        const scene=page.locator('[data-story-index="'+i+'"]');
        await scene.waitFor();
        assert.equal(await scene.getAttribute('data-story-state-id'),states[i].stateId);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        if([0,2,11,18].includes(i)){
          const text=await scene.innerText();
          await fs.writeFile('maple-evidence/'+width+'-'+i+'.txt',text);
          await page.screenshot({path:'maple-evidence/'+width+'-'+i+'.png',fullPage:true});
          if(i===11) for(const n of [311,318]) assert.match(text,new RegExp('\\b'+n+'\\b'));
          if(i===18) assert.match(text,/474/);
        }
      }
      await page.reload();
      await page.locator('[data-story-index="18"]').waitFor();
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});