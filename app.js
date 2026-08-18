// Configuração do Firebase Oficial Fluxo Tech
const firebaseConfig = {
  apiKey: "AIzaSyAl3aKhXjAuME_gcDld3Tbu8ru2slUeS0o",
  authDomain: "fluxo-tech2005.firebaseapp.com",
  databaseURL: "https://fluxo-tech2005-default-rtdb.firebaseio.com",
  projectId: "fluxo-tech2005",
  storageBucket: "fluxo-tech2005.firebasestorage.app",
  messagingSenderId: "789289943112",
  appId: "1:789289943112:web:912d08f32b48d3c24e987d"
};

// Inicialização do Firebase
let database = null;
try {
  if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    database = firebase.database();
    console.log('Firebase conectado no CLIENTE com sucesso!');
  }
} catch (err) {
  console.warn('Firebase init warning:', err);
}

const WHATSAPP_OFICIAL = '556798381864';
let deferredInstallPrompt = null;
let currentMediaAttachment = null;
let mediaRecorder = null;
let audioChunks = [];
let audioTimer = null;
let audioSeconds = 0;

// Registro do Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(console.warn);
  });
}

// Captura do evento de Instalação PWA
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btnInstall = document.getElementById('btnInstall');
  if (btnInstall) btnInstall.style.display = 'inline-flex';
});

// Toast Helper
function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>⚡ ${msg}</span>`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// Perfil do Cliente
function loadClientProfile() {
  try {
    const raw = localStorage.getItem('fluxo_cliente_profile');
    if (raw) {
      const p = JSON.parse(raw);
      if (document.getElementById('inputNome')) document.getElementById('inputNome').value = p.nome || '';
      if (document.getElementById('inputEmpresa')) document.getElementById('inputEmpresa').value = p.empresa || '';
      if (document.getElementById('inputTelefone')) document.getElementById('inputTelefone').value = p.telefone || '';
    }
  } catch {}
}

function saveClientProfile() {
  const nome = document.getElementById('inputNome')?.value.trim();
  const empresa = document.getElementById('inputEmpresa')?.value.trim();
  const telefone = document.getElementById('inputTelefone')?.value.trim();

  if (!nome || !telefone) {
    showToast('Preencha seu Nome e Telefone');
    return false;
  }

  localStorage.setItem('fluxo_cliente_profile', JSON.stringify({ nome, empresa, telefone }));
  showToast('Cadastro salvo com sucesso!');
  return true;
}

// Manipulação de Foto e Vídeo
function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    currentMediaAttachment = {
      type: 'image',
      dataUrl: reader.result,
      fileName: file.name,
      fileSize: file.size
    };
    renderPreview();
  };
  reader.readAsDataURL(file);
}

function handleVideoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    currentMediaAttachment = {
      type: 'video',
      dataUrl: reader.result,
      fileName: file.name,
      fileSize: file.size
    };
    renderPreview();
  };
  reader.readAsDataURL(file);
}

function renderPreview() {
  const box = document.getElementById('previewContainer');
  if (!box) return;

  if (!currentMediaAttachment) {
    box.innerHTML = '';
    box.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  if (currentMediaAttachment.type === 'image') {
    box.innerHTML = `
      <div class="preview-box">
        <img src="${currentMediaAttachment.dataUrl}" />
        <button type="button" class="btn btn-outline" style="margin-top:6px;width:100%;padding:6px;" onclick="removeAttachment()">Remover Foto</button>
      </div>`;
  } else if (currentMediaAttachment.type === 'video') {
    box.innerHTML = `
      <div class="preview-box">
        <video src="${currentMediaAttachment.dataUrl}" controls></video>
        <button type="button" class="btn btn-outline" style="margin-top:6px;width:100%;padding:6px;" onclick="removeAttachment()">Remover Vídeo</button>
      </div>`;
  } else if (currentMediaAttachment.type === 'audio') {
    box.innerHTML = `
      <div class="preview-box">
        <audio src="${currentMediaAttachment.dataUrl}" controls style="width:100%;"></audio>
        <button type="button" class="btn btn-outline" style="margin-top:6px;width:100%;padding:6px;" onclick="removeAttachment()">Remover Áudio</button>
      </div>`;
  }
}

function removeAttachment() {
  currentMediaAttachment = null;
  renderPreview();
}

// Gravação de Áudio
async function startAudioRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    audioSeconds = 0;
    
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onload = () => {
        currentMediaAttachment = {
          type: 'audio',
          dataUrl: reader.result,
          fileName: `audio_${Date.now()}.webm`,
          fileSize: blob.size,
          duration: audioSeconds
        };
        renderPreview();
      };
      reader.readAsDataURL(blob);
      stream.getTracks().forEach(t => t.stop());
    };

    mediaRecorder.start();
    document.getElementById('audioRecorderBox').style.display = 'flex';

    audioTimer = setInterval(() => {
      audioSeconds++;
      const min = Math.floor(audioSeconds / 60).toString().padStart(2, '0');
      const sec = (audioSeconds % 60).toString().padStart(2, '0');
      document.getElementById('recordingTimer').innerText = `${min}:${sec}`;
    }, 1000);
  } catch (err) {
    alert('Permissão de microfone necessária para gravação de áudio.');
  }
}

function stopAudioRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
  clearInterval(audioTimer);
  document.getElementById('audioRecorderBox').style.display = 'none';
}

function cancelAudioRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
  clearInterval(audioTimer);
  document.getElementById('audioRecorderBox').style.display = 'none';
  audioChunks = [];
}

// Envio de Mensagem
async function sendMessage(sendToWhatsApp = false) {
  const nome = document.getElementById('inputNome')?.value.trim();
  const empresa = document.getElementById('inputEmpresa')?.value.trim();
  const telefone = document.getElementById('inputTelefone')?.value.trim();
  const texto = document.getElementById('inputTexto')?.value.trim();

  if (!nome || !telefone) {
    showToast('Por favor, preencha seu Nome e Telefone acima.');
    return;
  }

  if (!texto && !currentMediaAttachment) {
    showToast('Digite uma mensagem ou anexe uma foto, vídeo ou áudio.');
    return;
  }

  // Salva perfil automaticamente
  localStorage.setItem('fluxo_cliente_profile', JSON.stringify({ nome, empresa, telefone }));

  const timestamp = Date.now();
  const dateFormatted = new Date().toLocaleString('pt-BR');
  const msgObj = {
    id: `msg_${timestamp}`,
    clientNome: nome,
    clientEmpresa: empresa || 'Não informada',
    clientTelefone: telefone,
    texto: texto || '',
    midia: currentMediaAttachment || null,
    timestamp: timestamp,
    dataHoraFormatada: dateFormatted,
    lida: false,
    respondida: false,
    origem: 'cliente_pwa'
  };

  // Salva no LocalStorage
  try {
    const existing = JSON.parse(localStorage.getItem('fluxo_local_msgs') || '[]');
    existing.unshift(msgObj);
    localStorage.setItem('fluxo_local_msgs', JSON.stringify(existing));
    renderHistory();
  } catch {}

  // Salva no Firebase
  if (database) {
    try {
      await database.ref(`mensagens/${msgObj.id}`).set(msgObj);
    } catch (err) {
      console.warn('Firebase error:', err);
    }
  }

  // Envio Direto ao WhatsApp
  if (sendToWhatsApp) {
    let waText = `*⚡ Atendimento Fluxo Tech*\n\n👤 *Nome:* ${nome}\n🏢 *Empresa:* ${empresa || 'N/I'}\n📱 *Telefone:* ${telefone}\n\n💬 *Mensagem:*\n${texto || '(Sem texto)'}`;
    if (currentMediaAttachment) {
      waText += `\n\n📎 *[${currentMediaAttachment.type.toUpperCase()} anexado no App]*`;
    }
    window.open(`https://wa.me/${WHATSAPP_OFICIAL}?text=${encodeURIComponent(waText)}`, '_blank');
  }

  // Limpa campos
  document.getElementById('inputTexto').value = '';
  removeAttachment();
  showToast(sendToWhatsApp ? 'Enviado para WhatsApp & Firebase!' : 'Mensagem enviada com sucesso!');
}

// Histórico de Mensagens
function renderHistory() {
  const container = document.getElementById('historyList');
  if (!container) return;

  const msgs = JSON.parse(localStorage.getItem('fluxo_local_msgs') || '[]');
  if (msgs.length === 0) {
    container.innerHTML = `<p style="text-align:center;font-size:12px;color:var(--text-muted);padding:16px;">Nenhuma mensagem enviada ainda.</p>`;
    return;
  }

  container.innerHTML = msgs.map(m => `
    <div class="history-item">
      <div class="history-item-header">
        <span>${m.dataHoraFormatada}</span>
        <span class="status-tag ${m.respondida ? 'replied' : (m.lida ? 'read' : '')}">
          ${m.respondida ? '✓✓ Respondida' : (m.lida ? '✓ Lida pelo suporte' : '✓ Enviada')}
        </span>
      </div>
      <div style="font-size:13px;line-height:1.4;">${m.texto || ''}</div>
      ${m.midia ? `<div style="font-size:11px;color:var(--cyan-primary);margin-top:4px;">📎 Anexo: ${m.midia.type.toUpperCase()} (${m.midia.fileName || 'arquivo'})</div>` : ''}
    </div>
  `).join('');
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  loadClientProfile();
  renderHistory();

  document.getElementById('fileImage')?.addEventListener('change', handleImageUpload);
  document.getElementById('fileVideo')?.addEventListener('change', handleVideoUpload);
});