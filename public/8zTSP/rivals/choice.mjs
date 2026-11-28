import { R9H_BUILD, WEB_APP_VERSION } from '../engine-build.mjs';

export const RIVALS = {
  lkh: { label: 'LKH 3.0.14', min: 3, max: 1500000 },
  eax: { label: 'GA-EAX 1.0', min: 51, max: 3500 },
  ortools: { label: 'Google OR-Tools Routing 9.15', min: 3, max: 3500 },
  concorde: { label: 'Concorde 03.12.19', min: 5, max: 3500 },
};

export function mountEngineChoice(anchor, change, engineBuild, selectOtherEngine) {
  const block = document.createElement('div');
  block.className = 'tsp-engine-choice';
  const label = document.createElement('label');
  const caption = document.createElement('span');
  const select = document.createElement('select');
  select.id = 'tsp-engine';
  const r9h = engineBuild.engineRevision === R9H_BUILD.engineRevision;
  const engineOptions = [['8ztsp', `8zTSP ${r9h ? 'R9h' : 'R9f'} · Web ${WEB_APP_VERSION}`]];
  if (selectOtherEngine) engineOptions.push(['8ztsp-other', `8zTSP ${r9h ? 'R9f' : 'R9h'} · Web ${WEB_APP_VERSION}`]);
  const rivals = Object.entries(RIVALS)
    .filter(([id]) => !selectOtherEngine || (id !== 'lkh' && id !== 'concorde'));
  for (const [id, text] of [...engineOptions, ...rivals.map(([id, engine]) => [id, engine.label])]) {
    select.add(new Option(text, id));
  }
  label.append(caption, select);
  const profile = document.createElement('label');
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.id = 'lkh-finland-profile';
  const profileCaption = document.createElement('span');
  profile.append(check, profileCaption);
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.hidden = true;
  block.append(label, profile, hint);
  const style = document.createElement('style');
  style.textContent = '.tsp-engine-choice{margin:12px 0}.tsp-engine-choice select{min-height:44px;font-size:16px;max-width:100%}.tsp-engine-choice label{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.tsp-engine-choice label[hidden],.tsp-engine-choice [hidden]{display:none!important}';
  block.append(style);
  anchor.before(block);
  select.onchange = () => {
    if (select.value === '8ztsp-other') {
      select.value = '8ztsp';
      selectOtherEngine();
      return;
    }
    change();
  };
  return {
    get value() { return select.value; },
    set value(value) { select.value = value; },
    get competition() { return !profile.hidden && check.checked; },
    sync({ language, active, available, finland, compatible }) {
      const sl = language === 'sl';
      const rival = RIVALS[select.value];
      caption.textContent = sl ? 'TSP motor' : 'TSP engine';
      profileCaption.textContent = sl ? 'Finski primerjalni profil' : 'Finland benchmark profile';
      select.disabled = active || !available;
      profile.hidden = select.value !== 'lkh' || !finland;
      check.disabled = select.disabled;
      hint.hidden = !rival || compatible;
      if (rival) {
        const size = rival.min + '–' + rival.max.toLocaleString(language);
        hint.textContent = sl ? 'Izberi zemljevid EUC_2D z ' + size + ' mesti.'
          : 'Choose an EUC_2D map with ' + size + ' cities.';
      }
    },
  };
}
