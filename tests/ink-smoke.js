// With the site open, run playwright-cli run-code --filename=tests/ink-smoke.js.
// A separate context keeps both the user's answers and their annotations untouched.
async page=>{
  const context=await page.context().browser().newContext({viewport:{width:1440,height:940}});
  try{
    const tab=await context.newPage();
    tab.setDefaultTimeout(4000);
    await tab.goto(new URL('/?course=hcm',page.url()).href);
    const title=tab.locator('.question-title'), choice=tab.locator('.option').first();
    const key=k=>tab.keyboard.press(k);
    let step=0;
    const check=async count=>{
      step++;
      await tab.waitForFunction(n=>new Set([...document.querySelectorAll('.ink-area [data-mark]')].map(el=>el.dataset.mark)).size===n,count)
        .catch(()=>{throw Error('Expected '+count+' marks at step '+step);});
    };
    const drag=async (node,x,y)=>{
      const box=await node.boundingBox();
      await tab.mouse.move(box.x+x,box.y+y);
      await tab.mouse.down();
      await tab.mouse.move(box.x+x+95,box.y+y+1,{steps:15});
      await tab.mouse.up();
    };
    await title.waitFor();
    await tab.evaluate(()=>document.fonts.ready.then(()=>true));
    await tab.locator('[data-ink=highlight]').click();
    await drag(title,24,13);
    await check(1);
    await key('p');
    await tab.locator('[data-ink=pen][aria-pressed=true]').waitFor();
    await drag(choice,56,35);
    await check(2);
    if(await tab.locator('.answer-heading').count())throw Error('Pen selected an answer');
    await key('Control+z');await check(1);
    await key('Control+y');await check(2);
    await key('d');await check(0);
    await key('a');await check(2);
    await key('Shift+Delete');await check(0);
    await key('Control+z');await check(2);
    await tab.reload();
    await title.waitFor();
    await check(2);
    await tab.setViewportSize({width:375,height:820});
    await title.scrollIntoViewIfNeeded();
    await tab.locator('line[data-mark]').first().waitFor({state:'attached'});
    await key('e');
    await tab.locator('[data-ink=erase][aria-pressed=true]').waitFor();
    await tab.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
    const box=await tab.locator('line[data-mark]').first().boundingBox();
    await tab.mouse.click(box.x+25,box.y+box.height/2);
    await check(1);
    await key('Escape');
    await choice.click();
    await tab.locator('.answer-heading').waitFor();
    await check(1);
    return 'PASS: drawing, highlight, question isolation, reset, undo/redo, reload, reflow, erase, answering';
  }finally{
    await context.close();
  }
}
