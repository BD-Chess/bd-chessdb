import { R9H_BUILD, WEB_APP_VERSION } from '../engine-build.mjs';

export const RIVALS = {
  lkh: { label: 'LKH 3.0.14', min: 3, max: 1500000 },
  eax: { label: 'GA-EAX 1.0', min: 51, max: 3500 },
  ortools: { label: 'Google OR-Tools Routing 9.15', min: 3, max: 3500 },
  concorde: { label: 'Concorde 03.12.19', min: 5, max: 3500 },
};

export const FINLAND_LKH = 'lkh-finland';
export const needsLaboratory = selection => ['lkh', FINLAND_LKH, 'concorde'].includes(selection);

export function mountEngineChoice(anchor, change, engineBuild, openLaboratory) {
  const block = document.createElement('div');
  block.className = 'tsp-engine-choice';
  const label = document.createElement('label');
  const caption = document.createElement('span');
  const select = document.createElement('select');
  select.id = 'tsp-engine';
  const lock = selection => openLaboratory && needsLaboratory(selection) ? ' 🔒' : '';
  const revision = engineBuild.engineRevision === R9H_BUILD.engineRevision ? 'R9h' : 'R9f';
  select.add(new Option(`8zTSP ${revision} · Web ${WEB_APP_VERSION}`, '8ztsp'));
  for (const [id, engine] of Object.entries(RIVALS)) {
    select.add(new Option(engine.label + lock(id), id));
  }
  const defaultLkh = select.options[1];
  const finlandLkh = new Option('', FINLAND_LKH);
  label.append(caption, select);
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.hidden = true;
  block.append(label, hint);
  const style = document.createElement('style');
  style.textContent = '.tsp-engine-choice{margin:12px 0}.tsp-engine-choice select{min-height:44px;font-size:16px;max-width:100%}.tsp-engine-choice label{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.tsp-engine-choice label[hidden],.tsp-engine-choice [hidden]{display:none!important}';
  block.append(style);
  anchor.before(block);
  select.onchange = () => {
    if (openLaboratory && needsLaboratory(select.value)) {
      const selection = select.value;
      select.value = '8ztsp';
      openLaboratory(selection);
      return;
    }
    change();
  };
  return {
    get value() { return select.value === FINLAND_LKH ? 'lkh' : select.value; },
    set value(value) { select.value = value; },
    get competition() { return select.value === FINLAND_LKH; },
    sync({ language, active, available, finland, compatible }) {
      const sl = language === 'sl';
      const rival = RIVALS[this.value];
      caption.textContent = sl ? 'TSP motor' : 'TSP engine';
      defaultLkh.text = `${RIVALS.lkh.label} · ${sl ? 'privzeti profil' : 'default profile'}${lock('lkh')}`;
      finlandLkh.text = `${RIVALS.lkh.label} · ${sl ? 'finski primerjalni profil' : 'Finland benchmark profile'}${lock(FINLAND_LKH)}`;
      if (finland && !finlandLkh.parentNode) defaultLkh.after(finlandLkh);
      if (!finland && finlandLkh.parentNode) {
        if (this.competition) select.value = 'lkh';
        finlandLkh.remove();
      }
      select.disabled = active || !available;
      hint.hidden = !rival || compatible;
      if (rival) {
        const size = rival.min + '–' + rival.max.toLocaleString(language);
        hint.textContent = sl ? 'Izberi zemljevid EUC_2D z ' + size + ' mesti.'
          : 'Choose an EUC_2D map with ' + size + ' cities.';
      }
    },
  };
}
