/** Optional, source-bound illustrations. Private prompts and Drive IDs stay off the public manifest. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {dialogueScene,renderDialogueParagraph,sceneActIndices} from './nara-dialogue.mjs';
import {renderResponsiveIllustration} from './nara-responsive-artwork.mjs';
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const bodyHash=r=>sha(JSON.stringify({title:r.title,deck:r.deck,shape:r.shape,scenes:r.scenes}));
const text=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
export const validateWebp=(bytes,width,height)=>{

        assert(bytes.length>=30&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP','illustration WebP header');
        const kind=bytes.toString('ascii',12,16);let w,h;
        if(kind==='VP8 '){assert(bytes.subarray(23,26).toString('hex')==='9d012a','illustration WebP VP8 marker');w=bytes.readUInt16LE(26)&0x3fff;h=bytes.readUInt16LE(28)&0x3fff}
        else if(kind==='VP8X'){w=bytes.readUIntLE(24,3)+1;h=bytes.readUIntLE(27,3)+1}
        else if(kind==='VP8L'){assert(bytes[20]===0x2f,'illustration WebP VP8L marker');w=1+(((bytes[22]&0x3f)<<8)|bytes[21]);h=1+(((bytes[24]&0x0f)<<10)|(bytes[23]<<2)|((bytes[22]&0xc0)>>6))}
        else throw Error('illustration unsupported WebP encoding');
        assert(w===width&&h===height,'illustration WebP dimensions');
};

/** Whether a record is the featured Daily story; historical artwork keeps this guard. */
export function isSelectedDailyStory(root,record){
  if(!root||!/^\d{4}-\d{2}-\d{2}$/.test(record.date))return false;
  const instance=record.instance||record.id?.match(/:S([123])$/)?.[0].slice(1)||null;
  if(!instance)return true;
  try{
    const day=JSON.parse(fs.readFileSync(path.join(root,'public/Nara/daily/days',record.date+'.json'),'utf8'));
    return day.schema==='nara.daily.day.v1'&&day.date===record.date&&day.id===`NARA-D-${record.date}`&&/^S[123]$/.test(instance)&&day.featured_instance===instance;
  }catch{return false} // No confirmed selection means no candidate artwork.
}

/** A companion can have its own explicit v6 artwork only after its exact record is public. */
function publishedInstance(root,record,instance){
  try{
    const base=path.join(root,'public/Nara'),day=JSON.parse(fs.readFileSync(path.join(base,'daily/days',record.date+'.json'),'utf8'));
    if(day.schema!=='nara.daily.day.v1'||day.date!==record.date||day.id!==`NARA-D-${record.date}`||!Array.isArray(day.instances))return null;
    const entry=day.instances.find(x=>x.instance===instance);
    const file=`daily/records/${record.date}/${instance}.json`;
    if(!entry||entry.id!==`NARA-D-${record.date}:${instance}`||entry.record_file!==file||record.id!==entry.id)return null;
    const bytes=fs.readFileSync(path.join(base,file));
    if(!/^[a-f0-9]{64}$/.test(entry.record_sha256)||sha(bytes)!==entry.record_sha256||JSON.parse(bytes).content_sha256!==record.content_sha256)return null;
    return {day,entry};
  }catch{return null}
}

export function loadIllustrations(root,record,translation=null,{nonBlocking=false}={}){
  if(!root)return [];
  assert(/^\d{4}-\d{2}-\d{2}$/.test(record.date),'illustration date');
  const selected=isSelectedDailyStory(root,record);
  const base=path.join(root,'public','Nara');
  let instance=record.instance||record.id?.match(/:S([123])$/)?.[0].slice(1)||null;
  if(!instance&&record.id===`NARA-D-${record.date}`){
    const dayFile=path.join(base,'daily','days',record.date+'.json');
    if(fs.existsSync(dayFile)){
      const day=JSON.parse(fs.readFileSync(dayFile,'utf8'));
      if(day.schema==='nara.daily.day.v1'&&day.date===record.date&&day.id===record.id&&/^S[123]$/.test(day.featured_instance))instance=day.featured_instance;
    }
  }
  const suffix=instance?'-'+instance:'';
  const file=path.join(base,'daily','illustrations',record.date+suffix+'.json');
  if(!fs.existsSync(file))return [];
  try {
    const m=JSON.parse(fs.readFileSync(file,'utf8')),v6=m.schema==='nara.daily.illustrations.v6',v5=m.schema==='nara.daily.illustrations.v5',v4=m.schema==='nara.daily.illustrations.v4'||v5,v3=m.schema==='nara.daily.illustrations.v3'||v4||v6,v2=m.schema==='nara.daily.illustrations.v2'||v3;
    const published=v6?publishedInstance(root,record,instance):null;
    if(!selected&&(!v6||!published))return [];
    if(v6)assert(published,'illustration requires a source-bound published instance');
    const englishOnly=v6&&!translation&&m.sl_content_sha256===null&&(published.day.late_publication||published.entry.late_addition)&&published.entry.translation_file===null&&published.entry.translation_sha256===null;
    const keys=['schema','story_id','date','edition','en_content_sha256','sl_content_sha256','images',...(v2?['instance']:[])];
    assert(m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length===keys.length&&Object.keys(m).every(k=>keys.includes(k)),'illustration manifest fields');
    if(v3&&!instance){
      assert(m.instance===null&&m.story_id===record.id&&m.date===record.date&&m.edition===record.revision?.edition,'illustration edition binding');
      assert(bodyHash(record)===record.content_sha256&&translation&&bodyHash(translation)===translation.content_sha256,'illustration body binding');
    } else if(v2){
      assert(/^S[123]$/.test(instance)&&m.instance===instance&&m.story_id===`NARA-D-${record.date}:${instance}`,'illustration instance binding');
      assert(m.edition===(record.revision?.edition??null)&&m.date===record.date,'illustration edition binding');
      assert(bodyHash(record)===record.content_sha256,'illustration English body binding');
      assert(englishOnly||(translation&&bodyHash(translation)===translation.content_sha256),'illustration translated body binding');
      if(translation?.source_content_sha256!==undefined)assert(translation.source_content_sha256===record.content_sha256,'illustration translation source binding');
    } else assert(m.schema==='nara.daily.illustrations.v1'&&m.story_id===record.id&&m.date===record.date&&m.edition===record.revision?.edition,'illustration edition binding');
    assert(m.en_content_sha256===record.content_sha256&&(englishOnly||(translation&&m.sl_content_sha256===translation.content_sha256)),'illustration language content binding');
    assert(Array.isArray(m.images)&&m.images.length>0&&m.images.length<=record.scenes.length&&(!v2||m.images.length<=3)&&(!v4||m.images.length===3),'illustration scene count');
    let prior=0,priorParagraph=0;
    for(const [momentIndex,image] of m.images.entries()){
      const fields=['scene','src','width','height','alt_en','alt_sl','sha256',...(v3?['after_paragraph']:[]),...(v4?['moment_id','variants','en_paragraph_sha256','sl_paragraph_sha256']:[])];
      const optional=[...(v2?['generation_prompt_sha256','model_reported','claude_review','review_reply_sha256']:[]),];
      assert(image&&typeof image==='object'&&!Array.isArray(image)&&fields.every(k=>Object.hasOwn(image,k))&&Object.keys(image).every(k=>fields.includes(k)||optional.includes(k)),'illustration image fields');
      assert(Number.isInteger(image.scene)&&image.scene>=1&&image.scene<=record.scenes.length&&(v3?image.scene>=prior:image.scene>prior),'illustration scene order');
      if(v3){
        const en=record.scenes[image.scene-1].paragraphs,sl=translation?.scenes[image.scene-1]?.paragraphs;
        assert(englishOnly||(sl&&en.length===sl.length),'illustration translated paragraph structure');
        assert(Number.isInteger(image.after_paragraph)&&image.after_paragraph>=1&&image.after_paragraph<=en.length,'illustration paragraph anchor');
        assert(image.scene>prior||image.after_paragraph>priorParagraph,'illustration paragraph order');
        if(v4){
          assert(image.moment_id===`moment-0${momentIndex+1}`,'responsive moment identity');
          assert(image.en_paragraph_sha256===sha(Buffer.from(en[image.after_paragraph-1],'utf8'))&&image.sl_paragraph_sha256===sha(Buffer.from(sl[image.after_paragraph-1],'utf8')),'responsive source paragraph hash');
        }
        priorParagraph=image.after_paragraph;
      }
      prior=image.scene;
      assert(image.width===(v3&&record.date==='2026-10-05'&&!instance?1919:1672)&&image.height===(v3&&record.date==='2026-10-05'&&!instance?1080:941),'illustration image dimensions');
      assert(text(image.alt_en,300)&&text(image.alt_sl,300),'illustration alt text');
      const prefix=`assets/img/daily/${record.date}/${instance&&v2?instance+'/':''}`;
      if(v3)assert(image.src?.endsWith('.webp'),'illustration v3 WebP delivery');
      const hdPrefix=v3&&record.date==='2026-10-05'&&!instance?prefix+'HD/':prefix;
      assert(typeof image.src==='string'&&image.src.startsWith(hdPrefix)&&/^[A-Za-z0-9_.-]+\.(?:png|webp)$/.test(image.src.slice(hdPrefix.length)),'illustration unsafe source path');
      const asset=path.join(base,image.src);assert(fs.existsSync(asset)&&fs.statSync(asset).isFile(),'illustration missing static file');
      const bytes=fs.readFileSync(asset);assert(/^[a-f0-9]{64}$/.test(image.sha256)&&sha(bytes)===image.sha256,'illustration source hash mismatch');
      if(image.src.endsWith('.webp'))validateWebp(bytes,image.width,image.height);
      if(v4){
        const variants=image.variants;
        assert(variants&&typeof variants==='object'&&!Array.isArray(variants)&&Object.keys(variants).length===2&&Object.hasOwn(variants,'L_HD')&&Object.hasOwn(variants,'P_HD'),'responsive two HD variant slots');
        const rootAssets=fs.realpathSync(path.join(base,'assets/img/daily'));
        for(const [slot,dimensions] of [['L_HD',[1672,941]],['P_HD',v5?[941,1672]:[1080,1920]]]){
          const variant=variants[slot];
          assert(variant&&typeof variant==='object'&&!Array.isArray(variant)&&Object.keys(variant).length===4&&['src','width','height','sha256'].every(k=>Object.hasOwn(variant,k)),'responsive variant fields');
          assert(variant.width===dimensions[0]&&variant.height===dimensions[1],'responsive variant dimensions');
          assert(typeof variant.src==='string'&&variant.src.startsWith(prefix)&&/^[A-Za-z0-9_.-]+\.webp$/.test(variant.src.slice(prefix.length)),'responsive unsafe variant path');
          assert(/^[a-f0-9]{64}$/.test(variant.sha256),'responsive variant hash format');
          const vf=path.join(base,variant.src);
          assert(fs.existsSync(vf)&&fs.statSync(vf).isFile(),'responsive variant missing file');
          assert(fs.realpathSync(vf).startsWith(rootAssets+path.sep),'responsive variant outside artwork root');
          const vb=fs.readFileSync(vf);
          assert(sha(vb)===variant.sha256,'responsive variant hash mismatch');
          validateWebp(vb,variant.width,variant.height);
        }
        for(const key of ['src','width','height','sha256'])assert(image[key]===variants.L_HD[key],'responsive landscape fallback binding');
      }
      if(v2){
        if(image.src.endsWith('.png'))assert(bytes.length>=24&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&bytes.subarray(12,16).toString()==='IHDR'&&bytes.readUInt32BE(16)===image.width&&bytes.readUInt32BE(20)===image.height,'illustration PNG dimensions');
        for(const k of ['generation_prompt_sha256','review_reply_sha256'])if(image[k]!==undefined)assert(/^[a-f0-9]{64}$/.test(image[k]),'illustration provenance hash');
        if(image.model_reported!==undefined)assert(text(image.model_reported,120),'illustration model label');
        if(image.claude_review!==undefined)assert(['PASS','MISSING','FIX_LIMIT_REACHED'].includes(image.claude_review),'illustration review verdict');
      }
    }
    const withMotion=m.images.map((image,idx)=>{
      const relL=`assets/video/daily/${record.date}/M0${idx+1}_L_loop.mp4`;
      const relP=`assets/video/daily/${record.date}/M0${idx+1}_P_loop.mp4`;
      const absL=path.join(base,relL),absP=path.join(base,relP);
      const hasL=fs.existsSync(absL)&&fs.statSync(absL).isFile();
      const hasP=fs.existsSync(absP)&&fs.statSync(absP).isFile();
      const video={...(hasL?{video_src:relL}:{}),...(hasP?{video_src_p:relP}:{})};
      return v4?{...image,responsive:true,story_id:m.story_id,...video}:{...image,...video};
    });
    return withMotion;
  } catch(error){
    // Automatic instance images are optional; invalid assets cannot hold a text release.
    if(instance&&nonBlocking)return [];
    throw error;
  }
}
export const renderIllustration=(image,lang='en')=>image.responsive?renderResponsiveIllustration(image,lang):'<figure class="daily-scene-figure"><img src="'+esc(image.src)+'" alt="'+esc(lang==='sl'?image.alt_sl:image.alt_en)+'" width="'+image.width+'" height="'+image.height+'" loading="lazy" decoding="async"></figure>';

/** One-based anchors; legacy manifests remain at scene end. EN/SL share structural indices. */
export function renderSceneParagraphs(scene,sceneNumber,images=[],lang='en',storyDate){
  return scene.paragraphs.map((p,j)=>renderDialogueParagraph(scene,j,2,storyDate)+paragraphImages(scene,sceneNumber,j,images,lang)).join('\n');
}

const paragraphImages=(scene,sceneNumber,index,images,lang)=>images.filter(x=>x.scene===sceneNumber&&(x.after_paragraph??scene.paragraphs.length)===index+1).map(x=>renderIllustration(x,lang)).join('');

/** Acts are presented before scene headings; anchors keep their source indices. */
export function renderStoryScene(scene,sceneNumber,images=[],lang='en',heading=2,storyDate){
  const acts=sceneActIndices(scene,storyDate);
  const opening=acts.map(j=>renderDialogueParagraph(scene,j,heading,storyDate)+paragraphImages(scene,sceneNumber,j,images,lang)).join('\n');
  const paragraphs=scene.paragraphs.map((p,j)=>acts.includes(j)?null:renderDialogueParagraph(scene,j,heading,storyDate)+paragraphImages(scene,sceneNumber,j,images,lang)).filter(p=>p!==null).join('\n');
  return '<section>'+opening+'<h'+heading+(dialogueScene(scene,storyDate)?' class="scene"':'')+'>'+String(sceneNumber).padStart(2,'0')+' · '+esc(scene.title)+'</h'+heading+'>'+paragraphs+'</section>';
}
