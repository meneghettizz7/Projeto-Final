const TOTAL_VAGAS = 4;
const vagas = [null, null, null, null];
const desenhoCarro = '<div class="car"><img src="img/carro.png" class="car-image" alt="Carro estacionado visto de cima"></div>';

const ocupadas = document.getElementById("ocupadas");
const disponiveis = document.getElementById("disponiveis");
const taxa = document.getElementById("taxa");
const progressBar = document.getElementById("progressBar");
const conexao = document.getElementById("conexaoSite");

function atualizarPainel() {
  const totalOcupadas = vagas.filter(v => v === true).length;
  const totalDisponiveis = vagas.filter(v => v === false).length;
  const percentual = Math.round((totalOcupadas / TOTAL_VAGAS) * 100);
  ocupadas.textContent = String(totalOcupadas).padStart(2, "0");
  disponiveis.textContent = String(totalDisponiveis).padStart(2, "0");
  taxa.textContent = vagas.includes(null) ? "—" : percentual;
  progressBar.style.width = `${percentual}%`;

  vagas.forEach((ocupada, indice) => {
    const numero = indice + 1;
    const card = document.querySelector(`[data-slot="${numero}"]`);
    card.classList.toggle("occupied", ocupada);
    card.classList.toggle("available", ocupada === false);
    card.querySelector(".status").textContent = ocupada === null ? "SEM LEITURA" : ocupada ? "OCUPADA" : "LIVRE";
    card.querySelector(".slot-description").textContent = ocupada === null ? "Estado desconhecido" : ocupada ? "Veículo estacionado" : "Vaga disponível";
    const space = card.querySelector(".car-space");
    if (Boolean(space.firstElementChild) !== (ocupada === true)) space.innerHTML = ocupada ? desenhoCarro : "";
  });
}

function atualizarConexao(online) {
  conexao.innerHTML = `<i></i> ${online ? "ESP32 conectada" : "ESP32 desconectada"}`;
  conexao.classList.toggle("offline", !online);
}

async function buscarEstado() {
  try {
    const resposta = await fetch('/api/status', { cache: 'no-store' });
    if (!resposta.ok) throw new Error('Falha ao consultar servidor');
    const dados = await resposta.json();
    for (let i=0;i<4;i++) vagas[i] = dados.online ? dados.slots[i] : null;
    document.getElementById("gateStatus").textContent = !dados.online ? "Cancela: sem comunicação" : dados.gateOpen ? "Cancela aberta (comando)" : "Cancela fechada (comando)";
    atualizarPainel();
    atualizarConexao(dados.online === true);
  } catch (erro) {
    vagas.fill(null); atualizarPainel();
    document.getElementById("gateStatus").textContent = "Cancela: sem comunicação";
    atualizarConexao(false);
    console.warn('Não foi possível atualizar o estado das vagas:', erro);
  }
}

const formatadorData = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long", day: "2-digit", month: "long", year: "numeric"
});
function atualizarRelogio() {
  const agora = new Date();
  const data = formatadorData.format(agora);
  document.getElementById("dataAtual").textContent = data.charAt(0).toUpperCase() + data.slice(1);
  document.getElementById("horaAtual").textContent = agora.toLocaleTimeString("pt-BR");
}

document.getElementById("anoAtual").textContent = new Date().getFullYear();
document.getElementById("totalVagas").textContent = String(TOTAL_VAGAS).padStart(2, "0");
atualizarRelogio();
setInterval(atualizarRelogio, 1000);
buscarEstado();
setInterval(buscarEstado, 1500);

if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(console.warn));
}
