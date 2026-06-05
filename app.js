// Core application logic
let currentDayIndex = 0;
let isUnlocked = localStorage.getItem("vaultUnlocked") === "true";
let snippetsCache = {};

// Update project count badge
document.getElementById("projectCount").textContent = 
  `✨ daily snippet • ${SNIPPETS.length} interactive projects`;

// Build navigation buttons
function buildNav() {
  const nav = document.getElementById('dayNav');
  nav.innerHTML = '';
  
  SNIPPETS.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.className = 'day-btn';
    btn.innerText = s.name.split('·')[0]; // Shows "Day 1", "Day 2", etc.
    btn.title = s.name;
    btn.addEventListener('click', () => {
      currentDayIndex = i;
      renderDay(currentDayIndex);
    });
    nav.appendChild(btn);
  });
}

// Load snippet HTML from snippets folder
async function loadSnippet(fileName) {
  if (snippetsCache[fileName]) {
    return snippetsCache[fileName];
  }
  
  try {
    const response = await fetch(`snippets/${fileName}`);
    if (!response.ok) throw new Error(`Failed to load ${fileName}`);
    const html = await response.text();
    snippetsCache[fileName] = html;
    return html;
  } catch (error) {
    console.error('Error loading snippet:', error);
    return `<div style="text-align:center; padding:40px; color:red;">
      ❌ Failed to load snippet. Make sure ${fileName} exists in /snippets folder
    </div>`;
  }
}

// Render selected day
async function renderDay(dayIdx) {
  const snippet = SNIPPETS[dayIdx];
  if (!snippet) return;
  
  // Show loading state
  document.getElementById('livePreview').innerHTML = '<div style="text-align:center; padding:60px;">⏳ Loading preview...</div>';
  document.getElementById('codeBlock').innerText = '// Loading source code...';
  
  // Load the HTML
  const html = await loadSnippet(snippet.file);
  
  // Inject into preview
  const preview = document.getElementById('livePreview');
  preview.innerHTML = html;

  // Execute any <script> tags included in the snippet HTML so snippet JS runs
  (function executeSnippetScripts(container, htmlString) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlString, 'text/html');
      const scripts = doc.querySelectorAll('script');
      scripts.forEach(oldScript => {
        const newScript = document.createElement('script');
        if (oldScript.src) {
          newScript.src = oldScript.src;
          newScript.async = false; // preserve execution order
        } else {
          newScript.textContent = oldScript.textContent;
        }
        container.appendChild(newScript);
      });
    } catch (err) {
      console.warn('Could not execute snippet scripts:', err);
    }
  })(preview, html);
  
  // Show source code
  const codeBlock = document.getElementById('codeBlock');
  codeBlock.innerText = html;
  
  // Apply blur if not unlocked
  if (!isUnlocked) {
    codeBlock.style.filter = 'blur(6px)';
    codeBlock.style.userSelect = 'none';
    document.getElementById('copyCodeBtn').disabled = true;
    document.getElementById('copyCodeBtn').style.opacity = '0.5';
  } else {
    codeBlock.style.filter = 'blur(0px)';
    codeBlock.style.userSelect = 'text';
    document.getElementById('copyCodeBtn').disabled = false;
    document.getElementById('copyCodeBtn').style.opacity = '1';
  }
  
  // Update active button
  document.querySelectorAll('.day-btn').forEach((btn, idx) => {
    if (idx === dayIdx) btn.classList.add('active');
    else btn.classList.remove('active');
  });
}

// Unlock function
function unlockFullAccess() {
  if (isUnlocked) return;
  
  isUnlocked = true;
  localStorage.setItem("vaultUnlocked", "true");
  
  const gateDiv = document.getElementById('subscribeGate');
  gateDiv.style.opacity = '0.7';
  gateDiv.style.background = '#0a1a1f';
  document.getElementById('unlockMsg').innerHTML = '✅ CODE VAULT UNLOCKED • all snippets visible & copyable';
  
  const subBtn = document.getElementById('subscribeActionBtn');
  subBtn.innerText = '🔓 ACCESS GRANTED';
  subBtn.disabled = true;
  subBtn.style.background = '#2e7d64';
  
  // Remove blur from current code
  const codeBlock = document.getElementById('codeBlock');
  codeBlock.style.filter = 'blur(0px)';
  codeBlock.style.userSelect = 'text';
  document.getElementById('copyCodeBtn').disabled = false;
  document.getElementById('copyCodeBtn').style.opacity = '1';
}

// Subscribe button handler
document.getElementById('subscribeActionBtn').addEventListener('click', () => {
  // Open YouTube subscribe link (or your channel)
  window.open('https://www.youtube.com/@harshdeepcodes?sub_confirmation=1', '_blank');
  
  // Unlock after short delay
  setTimeout(() => {
    unlockFullAccess();
  }, 300);
});

// Copy code button
document.getElementById('copyCodeBtn').addEventListener('click', async () => {
  if (!isUnlocked) {
    alert('🔐 Please subscribe first to copy source code!');
    return;
  }
  
  const codeText = document.getElementById('codeBlock').innerText;
  await navigator.clipboard.writeText(codeText);
  alert('✨ Full source code copied to clipboard!');
});

// Initialize
buildNav();
// Load the most recent snippet (last in array)
renderDay(SNIPPETS.length - 1);