/**
 * ====================================
 * SISTEMA DE ANÁLISE DE ROLETA COM IA
 * ====================================
 * 
 * Este sistema utiliza aprendizado por reforço com TensorFlow.js
 * para identificar padrões em resultados de roleta.
 * 
 * Funcionalidades:
 * - Registro de resultados
 * - Análise estatística
 * - Rede neural para previsões
 * - Aprendizado contínuo
 * - Exportação de dados
 */

// ====================================
// CONFIGURAÇÃO DOS NÚMEROS DA ROLETA
// ====================================

// Números vermelhos na roleta europeia
const VERMELHOS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

// Números pretos na roleta europeia
const PRETOS = [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35];

// ====================================
// ESTRUTURA DE DADOS GLOBAL
// ====================================

let historico = []; // Array com todos os resultados registrados
let modelo = null; // Modelo de rede neural TensorFlow.js
let epocasTreinamento = 0; // Contador de épocas de treinamento
let acuraciaModelo = 0; // Acurácia do modelo

// ====================================
// FUNÇÕES AUXILIARES DA ROLETA
// ====================================

/**
 * Determina a cor de um número da roleta
 * @param {number} numero - Número da roleta (0-36)
 * @returns {string} - 'vermelho', 'preto' ou 'verde'
 */
function obterCor(numero) {
    if (numero === 0) return 'verde';
    if (VERMELHOS.includes(numero)) return 'vermelho';
    if (PRETOS.includes(numero)) return 'preto';
    return 'desconhecido';
}

/**
 * Determina o setor do número (1-12, 13-24, 25-36)
 * @param {number} numero - Número da roleta
 * @returns {number} - Setor (1, 2 ou 3)
 */
function obterSetor(numero) {
    if (numero === 0) return 0;
    if (numero >= 1 && numero <= 12) return 1;
    if (numero >= 13 && numero <= 24) return 2;
    if (numero >= 25 && numero <= 36) return 3;
    return 0;
}

/**
 * Determina se o número é par ou ímpar
 * @param {number} numero - Número da roleta
 * @returns {string} - 'par', 'ímpar' ou 'zero'
 */
function obterParidade(numero) {
    if (numero === 0) return 'zero';
    return numero % 2 === 0 ? 'par' : 'ímpar';
}

// ====================================
// MANIPULAÇÃO DE DADOS
// ====================================

/**
 * Adiciona um novo resultado ao histórico
 * @param {number} numero - Número sorteado
 */
function adicionarResultado(numero) {
    // Valida o número
    if (numero < 0 || numero > 36) {
        alert('Número inválido! Digite um valor entre 0 e 36.');
        return;
    }

    // Cria objeto do resultado
    const resultado = {
        id: historico.length + 1,
        numero: numero,
        cor: obterCor(numero),
        setor: obterSetor(numero),
        paridade: obterParidade(numero),
        timestamp: new Date().toISOString()
    };

    // Adiciona ao histórico
    historico.push(resultado);

    // Atualiza interface
    atualizarInterface();
    
    // Limpa o input
    document.getElementById('numeroInput').value = '';
    
    // Se temos dados suficientes, podemos gerar previsões
    if (historico.length >= 10) {
        gerarPrevisoes();
    }
}

/**
 * Remove o último resultado do histórico
 */
function desfazerUltimo() {
    if (historico.length === 0) {
        alert('Não há resultados para desfazer.');
        return;
    }

    if (confirm('Deseja remover o último resultado?')) {
        historico.pop();
        atualizarInterface();
    }
}

/**
 * Limpa todo o histórico
 */
function limparHistorico() {
    if (historico.length === 0) {
        alert('O histórico já está vazio.');
        return;
    }

    if (confirm('Deseja limpar todo o histórico? Esta ação não pode ser desfeita.')) {
        historico = [];
        modelo = null;
        epocasTreinamento = 0;
        acuraciaModelo = 0;
        atualizarInterface();
        atualizarStatusModelo();
    }
}

// ====================================
// ATUALIZAÇÃO DA INTERFACE
// ====================================

/**
 * Atualiza todos os elementos da interface
 */
function atualizarInterface() {
    atualizarTabela();
    atualizarEstatisticas();
    atualizarStatusModelo();
}

/**
 * Atualiza a tabela de histórico
 */
function atualizarTabela() {
    const tbody = document.getElementById('historicoBody');
    
    if (historico.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Nenhum resultado registrado</td></tr>';
        return;
    }

    // Mostra os últimos 20 resultados (mais recentes primeiro)
    const ultimosResultados = historico.slice(-20).reverse();
    
    tbody.innerHTML = ultimosResultados.map(r => `
        <tr>
            <td>${r.id}</td>
            <td class="numero-cell">${r.numero}</td>
            <td class="status-${r.cor}">${r.cor.toUpperCase()}</td>
            <td class="grupo-${r.setor}">Setor ${r.setor === 0 ? '-' : r.setor}</td>
            <td>${r.paridade.toUpperCase()}</td>
        </tr>
    `).join('');
}

/**
 * Atualiza as estatísticas gerais
 */
function atualizarEstatisticas() {
    // Total de jogadas
    document.getElementById('totalJogadas').textContent = historico.length;
    document.getElementById('amostras').textContent = historico.length;

    // Contagem por cor
    const vermelho = historico.filter(r => r.cor === 'vermelho').length;
    const preto = historico.filter(r => r.cor === 'preto').length;
    const verde = historico.filter(r => r.cor === 'verde').length;

    document.getElementById('totalVermelho').textContent = vermelho;
    document.getElementById('totalPreto').textContent = preto;
    document.getElementById('totalVerde').textContent = verde;

    // Contagem por setor
    const setor1 = historico.filter(r => r.setor === 1).length;
    const setor2 = historico.filter(r => r.setor === 2).length;
    const setor3 = historico.filter(r => r.setor === 3).length;

    document.getElementById('setor1').textContent = setor1;
    document.getElementById('setor2').textContent = setor2;
    document.getElementById('setor3').textContent = setor3;
}

/**
 * Atualiza o status do modelo de IA
 */
function atualizarStatusModelo() {
    const status = modelo ? 'Treinado' : 'Não treinado';
    document.getElementById('modeloStatus').textContent = status;
    document.getElementById('epocas').textContent = epocasTreinamento;
    document.getElementById('acuracia').textContent = `${acuraciaModelo.toFixed(1)}%`;
}

// ====================================
// PREPARAÇÃO DE DADOS PARA IA
// ====================================

/**
 * Converte os últimos N resultados em features para a rede neural
 * @param {number} janela - Número de resultados anteriores a considerar
 * @returns {Array} - Features normalizadas
 */
function prepararFeatures(janela = 5) {
    const features = [];
    
    // Precisa de pelo menos 'janela' resultados
    if (historico.length < janela + 1) return null;

    // Para cada resultado (exceto os primeiros 'janela')
    for (let i = janela; i < historico.length; i++) {
        const feature = [];
        
        // Pega os últimos 'janela' números
        for (let j = i - janela; j < i; j++) {
            const num = historico[j].numero;
            // Normaliza o número (0-36 → 0-1)
            feature.push(num / 36);
            
            // Adiciona informação de cor (one-hot encoding)
            feature.push(historico[j].cor === 'vermelho' ? 1 : 0);
            feature.push(historico[j].cor === 'preto' ? 1 : 0);
            feature.push(historico[j].cor === 'verde' ? 1 : 0);
            
            // Adiciona informação de setor (normalizado)
            feature.push(historico[j].setor / 3);
            
            // Adiciona paridade
            feature.push(historico[j].paridade === 'par' ? 1 : 0);
        }
        
        features.push(feature);
    }
    
    return features;
}

/**
 * Prepara os labels (próximo número) para treinamento
 * @param {number} janela - Tamanho da janela de análise
 * @returns {Array} - Labels normalizados
 */
function prepararLabels(janela = 5) {
    const labels = [];
    
    // Para cada feature, o label é o próximo número
    for (let i = janela; i < historico.length; i++) {
        // Normaliza o número (0-36 → 0-1)
        labels.push(historico[i].numero / 36);
    }
    
    return labels;
}

// ====================================
// CRIAÇÃO E TREINAMENTO DO MODELO
// ====================================

/**
 * Cria um modelo de rede neural sequencial
 * @param {number} inputShape - Tamanho do vetor de entrada
 * @returns {tf.Sequential} - Modelo criado
 */
function criarModelo(inputShape) {
    const model = tf.sequential();
    
    // Camada de entrada + primeira camada oculta
    // Dense: camada totalmente conectada
    // units: número de neurônios
    // activation: função de ativação (relu = Rectified Linear Unit)
    model.add(tf.layers.dense({
        inputShape: [inputShape],
        units: 64,
        activation: 'relu'
    }));
    
    // Dropout: previne overfitting desligando 20% dos neurônios aleatoriamente
    model.add(tf.layers.dropout({ rate: 0.2 }));
    
    // Segunda camada oculta
    model.add(tf.layers.dense({
        units: 32,
        activation: 'relu'
    }));
    
    model.add(tf.layers.dropout({ rate: 0.2 }));
    
    // Terceira camada oculta
    model.add(tf.layers.dense({
        units: 16,
        activation: 'relu'
    }));
    
    // Camada de saída
    // 1 neurônio: prevê o próximo número (normalizado)
    // activation: sigmoid (saída entre 0 e 1)
    model.add(tf.layers.dense({
        units: 1,
        activation: 'sigmoid'
    }));
    
    // Compila o modelo
    // optimizer: adam (Adaptive Moment Estimation)
    // loss: meanSquaredError (erro quadrático médio)
    // metrics: acompanha a acurácia
    model.compile({
        optimizer: tf.train.adam(0.001),
        loss: 'meanSquaredError',
        metrics: ['accuracy']
    });
    
    return model;
}

/**
 * Treina o modelo com os dados disponíveis
 */
async function treinarModelo() {
    // Valida quantidade mínima de dados
    if (historico.length < 20) {
        alert('É necessário pelo menos 20 resultados para treinar o modelo.');
        return;
    }

    // Exibe mensagem de carregamento
    document.getElementById('modeloStatus').textContent = 'Treinando...';

    try {
        // Prepara os dados
        const janela = 5;
        const features = prepararFeatures(janela);
        const labels = prepararLabels(janela);

        if (!features || features.length === 0) {
            alert('Erro ao preparar os dados para treinamento.');
            return;
        }

        // Converte para tensors (formato do TensorFlow)
        const xs = tf.tensor2d(features);
        const ys = tf.tensor2d(labels, [labels.length, 1]);

        // Cria o modelo se não existir
        if (!modelo) {
            const inputShape = features[0].length;
            modelo = criarModelo(inputShape);
        }

        // Treina o modelo
        // epochs: número de vezes que passa por todo o dataset
        // batchSize: número de amostras processadas antes de atualizar pesos
        // validationSplit: % dos dados usados para validação
        const history = await modelo.fit(xs, ys, {
            epochs: 50,
            batchSize: 8,
            validationSplit: 0.2,
            callbacks: {
                onEpochEnd: (epoch, logs) => {
                    // Atualiza informações a cada época
                    epocasTreinamento = epoch + 1;
                    acuraciaModelo = (logs.acc || 0) * 100;
                    atualizarStatusModelo();
                }
            }
        });

        // Limpa memória
        xs.dispose();
        ys.dispose();

        // Atualiza interface
        atualizarStatusModelo();
        gerarPrevisoes();

        alert('Modelo treinado com sucesso!');

    } catch (error) {
        console.error('Erro ao treinar modelo:', error);
        alert('Erro ao treinar o modelo. Verifique o console para detalhes.');
        document.getElementById('modeloStatus').textContent = 'Erro no treinamento';
    }
}

// ====================================
// GERAÇÃO DE PREVISÕES
// ====================================

/**
 * Gera previsões usando o modelo treinado
 */
async function gerarPrevisoes() {
    const container = document.getElementById('previsoesContainer');

    // Valida se há dados suficientes
    if (historico.length < 10) {
        container.innerHTML = '<div class="empty-state"><p>Registre pelo menos 10 resultados para gerar previsões</p></div>';
        return;
    }

    // Verifica se o modelo está treinado
    if (!modelo) {
        container.innerHTML = `
            <div class="empty-state">
                <p>Modelo não treinado. Clique em "Treinar Modelo" para começar.</p>
            </div>
        `;
        return;
    }

    try {
        // Prepara os últimos resultados como entrada
        const janela = 5;
        const ultimosResultados = historico.slice(-janela);
        
        const feature = [];
        for (const r of ultimosResultados) {
            feature.push(r.numero / 36);
            feature.push(r.cor === 'vermelho' ? 1 : 0);
            feature.push(r.cor === 'preto' ? 1 : 0);
            feature.push(r.cor === 'verde' ? 1 : 0);
            feature.push(r.setor / 3);
            feature.push(r.paridade === 'par' ? 1 : 0);
        }

        // Faz a previsão
        const inputTensor = tf.tensor2d([feature]);
        const previsao = modelo.predict(inputTensor);
        const valor = await previsao.data();
        
        // Converte de volta para número da roleta (0-36)
        const numeroPrevistoFloat = valor[0] * 36;
        const numeroPrevisto = Math.round(numeroPrevistoFloat);

        // Limpa memória
        inputTensor.dispose();
        previsao.dispose();

        // Análise estatística adicional
        const analiseSetores = analisarSetores();
        const analiseCores = analisarCores();
        const analiseSequencias = analisarSequencias();

        // Exibe as previsões
        container.innerHTML = `
            <div class="previsao-grid">
                <div class="previsao-card previsao-principal">
                    <div class="previsao-label">🎯 Previsão da IA</div>
                    <div class="previsao-numero">${numeroPrevisto}</div>
                    <div class="previsao-info">
                        Cor: <span class="status-${obterCor(numeroPrevisto)}">${obterCor(numeroPrevisto)}</span> | 
                        Setor: ${obterSetor(numeroPrevisto)}
                    </div>
                </div>

                <div class="previsao-card">
                    <div class="previsao-label">📊 Setor Mais Frequente</div>
                    <div class="previsao-valor grupo-${analiseSetores.maisFrequente}">
                        Setor ${analiseSetores.maisFrequente}
                    </div>
                    <div class="previsao-info">${analiseSetores.frequencia} ocorrências</div>
                </div>

                <div class="previsao-card">
                    <div class="previsao-label">🎨 Cor Predominante</div>
                    <div class="previsao-valor status-${analiseCores.predominante}">
                        ${analiseCores.predominante.toUpperCase()}
                    </div>
                    <div class="previsao-info">${analiseCores.frequencia} ocorrências</div>
                </div>

                <div class="previsao-card">
                    <div class="previsao-label">🔄 Tendência</div>
                    <div class="previsao-valor">${analiseSequencias.tendencia}</div>
                    <div class="previsao-info">${analiseSequencias.descricao}</div>
                </div>
            </div>

            <div class="aviso-previsao">
                ℹ️ Previsões baseadas em padrões estatísticos. 
                Não há garantia de acerto. Apenas para fins educacionais.
            </div>
        `;

    } catch (error) {
        console.error('Erro ao gerar previsões:', error);
        container.innerHTML = `
            <div class="empty-state">
                <p>Erro ao gerar previsões. Tente treinar o modelo novamente.</p>
            </div>
        `;
    }
}

// ====================================
// ANÁLISES ESTATÍSTICAS COMPLEMENTARES
// ====================================

/**
 * Analisa a frequência dos setores
 */
function analisarSetores() {
    const ultimos20 = historico.slice(-20);
    const contagem = { 1: 0, 2: 0, 3: 0 };
    
    ultimos20.forEach(r => {
        if (r.setor > 0) contagem[r.setor]++;
    });

    const maisFrequente = Object.keys(contagem).reduce((a, b) => 
        contagem[a] > contagem[b] ? a : b
    );

    return {
        maisFrequente: parseInt(maisFrequente),
        frequencia: contagem[maisFrequente]
    };
}

/**
 * Analisa a frequência das cores
 */
function analisarCores() {
    const ultimos20 = historico.slice(-20);
    const contagem = { vermelho: 0, preto: 0, verde: 0 };
    
    ultimos20.forEach(r => contagem[r.cor]++);

    const predominante = Object.keys(contagem).reduce((a, b) => 
        contagem[a] > contagem[b] ? a : b
    );

    return {
        predominante,
        frequencia: contagem[predominante]
    };
}

/**
 * Analisa sequências e padrões recentes
 */
function analisarSequencias() {
    const ultimos10 = historico.slice(-10);
    
    // Conta repetições de cor
    let repeticoesCor = 0;
    for (let i = 1; i < ultimos10.length; i++) {
        if (ultimos10[i].cor === ultimos10[i-1].cor) repeticoesCor++;
    }

    // Conta alternância de cores
    let alternancia = ultimos10.length - 1 - repeticoesCor;

    // Determina tendência
    let tendencia = 'Equilibrada';
    let descricao = 'Sem padrão claro';

    if (repeticoesCor > alternancia * 1.5) {
        tendencia = 'Repetição';
        descricao = 'Cores tendem a repetir';
    } else if (alternancia > repeticoesCor * 1.5) {
        tendencia = 'Alternância';
        descricao = 'Cores tendem a alternar';
    }

    return { tendencia, descricao };
}

// ====================================
// EXPORTAÇÃO DE DADOS
// ====================================

/**
 * Exporta os dados do histórico em formato JSON
 */
function exportarDados() {
    if (historico.length === 0) {
        alert('Não há dados para exportar.');
        return;
    }

    // Cria objeto com todos os dados
    const dados = {
        historico: historico,
        estatisticas: {
            total: historico.length,
            vermelho: historico.filter(r => r.cor === 'vermelho').length,
            preto: historico.filter(r => r.cor === 'preto').length,
            verde: historico.filter(r => r.cor === 'verde').length
        },
        modelo: {
            treinado: modelo !== null,
        },
        dataExportacao: new Date().toISOString()
    };

    // Converte para JSON
    const json = JSON.stringify(dados, null, 2);
    
    // Cria blob para download
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    // Cria link temporário e dispara download
    const a = document.createElement('a');
    a.href = url;
    a.download = `roleta-analise-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert('Dados exportados com sucesso!');
}

// ====================================
// EVENT LISTENERS
// ====================================

// Quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    // Botão Adicionar
    document.getElementById('btnAdd').addEventListener('click', () => {
        const input = document.getElementById('numeroInput');
        const numero = parseInt(input.value);
        if (!isNaN(numero)) {
            adicionarResultado(numero);
        } else {
            alert('Digite um número válido.');
        }
    });

    // Enter no input adiciona resultado
    document.getElementById('numeroInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('btnAdd').click();
        }
    });

    // Botão Desfazer
    document.getElementById('btnUndo').addEventListener('click', desfazerUltimo);

    // Botão Limpar
    document.getElementById('btnClear').addEventListener('click', limparHistorico);

    // Botão Treinar
    document.getElementById('btnTreinar').addEventListener('click', treinarModelo);

    // Botão Exportar
    document.getElementById('btnExportar').addEventListener('click', exportarDados);

    // Inicializa interface
    atualizarInterface();
});

// ====================================
// FIM DO SISTEMA
// ====================================