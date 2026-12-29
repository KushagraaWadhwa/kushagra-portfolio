const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const header = $('header');
const menu = $('.menu');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function syncMotion() {
  root.classList.toggle('paused', reduced.matches);
  window.dispatchEvent(new Event('motionchange'));
}
syncMotion();
reduced.addEventListener('change', syncMotion);
const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false
});
function showTime() { $('.baseline time').textContent = localTime.format(new Date()) + ' IST'; }
showTime();
setInterval(showTime, 15000);

const filters = document.querySelectorAll('[data-kind]');
const entries = document.querySelectorAll('[data-entry]');
document.querySelectorAll('[data-timeline]').forEach(link => {
  link.addEventListener('click', () => {
    const filter = Array.from(filters).find(item => item.dataset.kind === link.dataset.timeline);
    filter.click();
    filter.focus({preventScroll:true});
  });
});
filters.forEach(button => button.onclick = () => {
  filters.forEach(option => option.setAttribute('aria-pressed', option === button));
  entries.forEach(entry => {
    entry.hidden = button.dataset.kind !== 'all' && entry.dataset.entry !== button.dataset.kind;
  });
  activeEntry = null;
  measureHistory();
  if ($('.history').getBoundingClientRect().top < 0) $('#experience').scrollIntoView();
  scrollState();
});

// Measure once per layout change, then update the rail without reflow on scroll.
const historyList = $('.history');
const yearLabel = $('.year-display span');
let milestones = [], activeEntry, railTop, railLength;
function measureHistory() {
  const bounds = historyList.getBoundingClientRect();
  railTop = bounds.top + scrollY + 10;
  milestones = Array.from(entries).filter(item => !item.hidden).map(item => ({
    item, offset: item.getBoundingClientRect().top - bounds.top
  }));
  railLength = milestones.at(-1).offset;
  historyList.style.setProperty('--length', railLength + 'px');
  updateHistory();
}
function updateHistory() {
  if (!milestones.length) return;
  const progress = Math.min(railLength, Math.max(0, scrollY + innerHeight * .42 - railTop));
  historyList.style.setProperty('--travel', progress + 'px');
  const current = milestones.findLast(({offset}) => offset <= progress + 1).item;
  if (activeEntry === current) return;
  activeEntry = current;
  for (const {item, offset} of milestones) {
    item.classList.toggle('current', item === current);
    item.classList.toggle('reached', offset <= progress + 1);
  }
  const year = current.dataset.year;
  if (yearLabel.textContent !== year) {
    const direction = Number(year) < Number(yearLabel.textContent) ? 1 : -1;
    yearLabel.textContent = year;
    if (!reduced.matches) yearLabel.animate([
      {transform:'translateY(' + (direction * 42) + '%)', opacity:0},
      {transform:'translateY(0)', opacity:1}
    ], {duration:540, easing:'cubic-bezier(.18,.77,.24,1)'});
  }
}
const layout = new ResizeObserver(measureHistory);
layout.observe(document.body);
layout.observe(historyList);
window.addEventListener('resize', measureHistory);
document.fonts.ready.then(measureHistory);
measureHistory();

function toggleMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => toggleMenu(!header.classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
let previous = 0;
function scrollState() {
  const y = Math.max(0, scrollY);
  updateHistory();
  header.classList.toggle('floating', y > 42);
  $('#progress').style.transform = 'scaleX(' + y / Math.max(1, root.scrollHeight - innerHeight) + ')';
  if (Math.abs(y - previous) > 5 || y < 80) {
    header.classList.toggle('away', y > 140 && y > previous && !header.classList.contains('open'));
    previous = y;
  }
}
window.addEventListener('scroll', scrollState, {passive:true});
scrollState();

const toolkit = [
  {mode:1, names:['PyTorch','Hugging Face','QLoRA','LangChain','LlamaIndex','Google ADK'],
   example:'I fine-tuned Qwen2.5-VL with QLoRA to read handwritten prescriptions in English and Hindi.'},
  {mode:0, names:['Weaviate','Elasticsearch','SQL','PostgreSQL','MongoDB','SQLite'],
   example:'I tested keyword, vector and hybrid search in Weaviate on datasets ranging from 10,000 to a million objects.'},
  {mode:2, names:['Python','FastAPI','Flask','Django','pytest','Locust'],
   example:'I built an asynchronous FastAPI service that processes several bedside monitor feeds at once.'},
  {mode:3, names:['Docker','Nginx','GitHub Actions','Linux','Bash','Docker Compose'],
   example:'I deployed the patient monitoring dashboard with Docker Compose and Nginx, then automated releases with GitHub Actions.'}
];
const tabs = document.querySelectorAll('.tabs button');
function selectArea(index) {
  const area = toolkit[index];
  tabs.forEach((tab,i) => tab.setAttribute('aria-pressed', i === index));
  $('#tools').replaceChildren(...area.names.map(name => {
    const node = document.createElement('li');
    node.textContent = name;
    return node;
  }));
  $('#focus').textContent = area.example;
  $('#field').dataset.mode = area.mode;
  window.dispatchEvent(new Event('fieldchange'));
}
tabs.forEach((tab, i) => tab.onclick = () => selectArea(i));
selectArea(0);

const badgeBase = 'https://www.skills.google/public_profiles/2589f576-e283-47b3-bbdb-9dafdda16efa/badges/';
const panels = {
  adk: {
    category:'Google Skills · December 2025',
    title:'Google ADK',
    text:['Three skill badges covering Google’s Agent Development Kit, enterprise data and multi-agent deployment.'],
    links:[
      ['Build intelligent agents with Agent Development Kit (ADK)',badgeBase+'20904283'],
      ['Build AI Agents with Enterprise Databases',badgeBase+'20929604'],
      ['Deploy Multi-Agent Systems with Agent Development Kit (ADK) and Agent Engine',badgeBase+'21014796']
    ]
  },
  resume: {
    category:'Résumé · PDF',
    title:'Choose a résumé',
    text:['The software version focuses on backend development and performance testing. The AI version goes deeper into machine learning, retrieval and model fine-tuning.'],
    links:[['Software engineering', 'assets/Kushagra-Wadhwa-Software-public.pdf'], ['AI & machine learning', 'assets/Kushagra-Wadhwa-AI-public.pdf']]
  },
  sales: {
    category:'Python · FastAPI · SQLite · React',
    title:'SalesAssist AI',
    text:[
      'A customer asks, “Does this model work with the equipment we already own?” SalesAssist gives the rep a suggested answer and the exact pages to check while the customer is still on the call.',
      'I built a RAG pipeline that combines keyword search for exact model numbers with semantic search for questions phrased in the customer’s own words. It connects related passages across the rep’s PDFs and uses them to generate a cited answer.',
      'I replayed queries to measure retrieval recall, citation support and response times. If the reranking model fails to load, the combined rankings still work.'
    ],
    links:[['View on GitHub','https://github.com/KushagraaWadhwa/salesassist-ai']]
  },
  vitals: {
    category:'Qwen2.5-VL · QLoRA · FastAPI · React',
    title:'Patient monitoring',
    text:[
      'I used 4-bit QLoRA to fine-tune Qwen2.5-VL-3B-Instruct on 1,969 prescription images, with another 246 reserved for validation. The model reads handwritten prescriptions in English and Hindi and returns structured JSON with medication names, dosages, frequency and duration.',
      'For the live dashboard, I built an asynchronous FastAPI backend that processes multiple bedside monitor feeds in parallel with FFmpeg. Hospital teams can track heart rate, oxygen saturation and respiratory rate in React and set alert thresholds for each reading.',
      'I deployed the monitoring system with Docker Compose and Nginx and automated releases with GitHub Actions.'
    ],
    links:[['View the OCR model','https://huggingface.co/KushagraWadhwa/medical-prescription-ocr-india']]
  },
  flowise: {
    category:'Open source · MySQL · MariaDB · OpenTelemetry',
    title:'Two Flowise fixes',
    text:[
      'A JSON error kept showing up around the same character in large uploads. MySQL was cutting off the document content and metadata when they exceeded the size of a TEXT field. I wrote migrations for MySQL and MariaDB to use LONGTEXT instead.',
      'A second bug appeared when people ran Flowise through npx. The development workspace made tracing packages available, but the components package didn’t declare them. I added the dependencies and verified startup and tracing.'
    ],
    links:[['Database fix #5465','https://github.com/FlowiseAI/Flowise/pull/5465'],['Startup fix #5464','https://github.com/FlowiseAI/Flowise/pull/5464']]
  }
};
const dialog = $('#panel');
document.querySelectorAll('[data-dialog]').forEach(trigger => {
  trigger.onclick = () => {
    const item = panels[trigger.dataset.dialog];
    $('#title').textContent = item.title;
    $('#category').textContent = item.category;
    $('#body').replaceChildren(...item.text.map(text => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    }));
    $('#links').replaceChildren(...item.links.map(([title, url]) => {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.className = 'pill';
      a.textContent = title;
      return a;
    }));
    dialog.showModal();
    dialog.scrollTop = 0;
  };
});
document.querySelectorAll('dialog').forEach(modal => {
  modal.querySelector('.close').onclick = () => modal.close();
  modal.onclick = e => {
    if (e.target !== modal) return;
    const box = modal.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) modal.close();
  };
});

// Use the same full-page render on phones and desktops, independent of PDF plug-ins.
const diplomas = {
  programming: ['assets/iitm-programming-public.png', 'assets/iitm-programming-public.pdf'],
  science: ['assets/iitm-data-science-public.png', 'assets/iitm-data-science-public.pdf']
};
const diploma = $('#diploma');
const preview = $('.document-view');
const paper = preview.querySelector('img');
const zoom = $('#zoom');
function setZoom(enlarged, x=.5, y=.5) {
  preview.classList.toggle('enlarged', enlarged);
  zoom.textContent = enlarged ? 'Zoom out' : 'Zoom in';
  zoom.setAttribute('aria-pressed', enlarged);
  preview.scrollLeft = paper.clientWidth*x - preview.clientWidth/2;
  preview.scrollTop = paper.clientHeight*y - preview.clientHeight/2;
}
zoom.onclick = () => setZoom(!preview.classList.contains('enlarged'));
paper.onclick = e => setZoom(!preview.classList.contains('enlarged'),
  e.offsetX / paper.clientWidth, e.offsetY / paper.clientHeight);
const previewStatus = $('#preview-status');
let retryPreview;
diploma.addEventListener('close', () => clearTimeout(retryPreview));
function loadPreview(image) {
  clearTimeout(retryPreview);
  zoom.disabled = true;
  paper.style.visibility = 'hidden';
  previewStatus.textContent = 'Loading certificate…';
  paper.onload = () => {
    previewStatus.textContent = '';
    paper.style.visibility = '';
    zoom.disabled = false;
  };
  paper.onerror = () => {
    if (!diploma.open) return;
    paper.onerror = () => {
      previewStatus.textContent = 'The preview couldn’t load. Use Download PDF to view the certificate.';
    };
    retryPreview = setTimeout(() => {
      if (diploma.open) paper.src = image+'?retry=1';
    }, 650);
  };
  paper.src = image;
}
document.querySelectorAll('[data-diploma]').forEach(card => {
  card.onclick = () => {
    const name = card.querySelector('strong').textContent;
    const [image, pdf] = diplomas[card.dataset.diploma];
    $('#diploma-name').textContent = name;
    paper.alt = 'IIT Madras provisional certificate for Kushagra Wadhwa, '+name+', 30 December 2024';
    loadPreview(image);
    const download = diploma.querySelector('a');
    download.href = pdf;
    download.download = 'Kushagra Wadhwa - '+name+' - Public copy.pdf';
    diploma.showModal();
    diploma.scrollTop = 0;
    setZoom(false);
  };
});

const copyEmail = $('#copy');
let reset;
copyEmail.onclick = async () => {
  const email = $('a[href^="mailto"]');
  try {
    await navigator.clipboard.writeText(email.textContent);
    copyEmail.textContent = 'Copied!';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    copyEmail.textContent = 'Email selected';
  }
  clearTimeout(reset);
  reset = setTimeout(() => copyEmail.textContent = 'Copy email', 2500);
};

if (!reduced.matches && 'IntersectionObserver' in window) {
  root.classList.add('js');
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.remove('waiting');
      reveal.unobserve(entry.target);
    }
  }), {threshold:0.06});
  document.querySelectorAll('.reveal').forEach(el => {
    el.classList.add('waiting');
    reveal.observe(el);
  });
}
