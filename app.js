/**
 * app.js
 * 
 * Orquestrador da aplicação - conecta Simulador, FSM e UI.
 * 
 * SOLID - Single Responsibility Principle:
 * Esta classe tem apenas uma responsabilidade: coordenar os módulos
 * e atualizar a interface do usuário.
 * 
 * SOLID - Dependency Inversion Principle:
 * Depende de abstrações (callbacks) ao invés de implementações concretas,
 * permitindo trocar o simulador ou a FSM facilmente.
 */

/**
 * Classe que orquestra toda a aplicação.
 * Conecta o simulador de balança com a máquina de estados e atualiza a UI.
 */
class ScaleApp {
    /**
     * @param {Object} config - Configurações da aplicação
     * @param {number} config.maxReadings - Máximo de leituras a exibir (padrão: 20)
     * @param {number} config.intervalMs - Intervalo entre leituras em ms (padrão: 100)
     */
    constructor(config = {}) {
        // Configurações
        this.maxReadings = config.maxReadings || 20;
        this.intervalMs = config.intervalMs || 100;

        // Lista de leituras recentes (para exibição)
        this.recentReadings = [];

        // Referências aos elementos da UI
        this.elements = {};

        // Referências aos módulos
        this.simulator = null;
        this.stateMachine = null;
    }

    /**
     * Inicializa a aplicação.
     * Busca elementos da UI e cria as instâncias dos módulos.
     */
    init() {
        // Busca referências aos elementos da UI
        this._setupUIElements();

        // Cria a máquina de estados
        this.stateMachine = new WeightStateMachine(
            // Callback de mudança de estado
            (newState, oldState) => this._onStateChange(newState, oldState),
            // Callback de peso capturado
            (record) => this._onWeightCaptured(record)
        );

        // Cria o simulador de balança
        this.simulator = new ScaleSimulator(
            // Callback de leitura
            (reading) => this._onReading(reading),
            this.intervalMs
        );

        // Inicia o simulador
        this.simulator.start();

        // Atualiza estado inicial na UI
        this._updateStateDisplay(States.SEM_PESO);

        console.log('✅ Aplicação iniciada');
    }

    /**
     * Busca e armazena referências aos elementos da UI.
     * @private
     */
    _setupUIElements() {
        this.elements = {
            // Lista de leituras em tempo real
            readingsList: document.getElementById('readings-list'),

            // Lista de pesos capturados
            capturedList: document.getElementById('captured-list'),

            // Indicador de estado atual
            stateIndicator: document.getElementById('state-indicator'),

            // Texto do estado
            stateText: document.getElementById('state-text'),

            // Display da leitura atual
            currentReading: document.getElementById('current-reading'),

            // Contador de leituras
            readingsCount: document.getElementById('readings-count'),

            // Contador de capturas
            capturedCount: document.getElementById('captured-count')
        };
    }

    /**
     * Callback chamado a cada leitura do simulador.
     * @param {string} reading - Leitura da balança
     * @private
     */
    _onReading(reading) {
        // Processa a leitura na máquina de estados
        const result = this.stateMachine.processReading(reading);

        // Adiciona à lista de leituras recentes
        this._addReading(reading);

        // Atualiza display da leitura atual
        this._updateCurrentReading(reading, result.state);
    }

    /**
     * Callback chamado quando o estado da FSM muda.
     * @param {string} newState - Novo estado
     * @param {string} oldState - Estado anterior
     * @private
     */
    _onStateChange(newState, oldState) {
        this._updateStateDisplay(newState);
        console.log(`📊 Estado: ${oldState || 'inicial'} → ${newState}`);
    }

    /**
     * Callback chamado quando um peso é capturado.
     * @param {Object} record - Registro do peso capturado
     * @private
     */
    _onWeightCaptured(record) {
        this._addCapturedWeight(record);
        console.log(`⚖️ Peso capturado: ${record.weight}g às ${record.timestamp}`);
    }

    /**
     * Adiciona uma leitura à lista de exibição.
     * Remove leituras antigas para não poluir a tela.
     * @param {string} reading - Leitura da balança
     * @private
     */
    _addReading(reading) {
        // Adiciona nova leitura
        this.recentReadings.push({
            value: reading,
            time: new Date().toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                fractionalSecondDigits: 1
            })
        });

        // Remove leituras antigas se exceder o máximo
        while (this.recentReadings.length > this.maxReadings) {
            this.recentReadings.shift();
        }

        // Atualiza a UI
        this._renderReadingsList();
    }

    /**
     * Renderiza a lista de leituras recentes na UI.
     * @private
     */
    _renderReadingsList() {
        if (!this.elements.readingsList) return;

        // Limpa a lista atual
        this.elements.readingsList.innerHTML = '';

        // Adiciona cada leitura
        this.recentReadings.forEach((reading, index) => {
            const li = document.createElement('li');
            li.className = `reading-item ${this._getReadingClass(reading.value)}`;

            // Cria span para o tempo
            const timeSpan = document.createElement('span');
            timeSpan.className = 'reading-time';
            timeSpan.textContent = reading.time;

            // Cria span para o valor
            const valueSpan = document.createElement('span');
            valueSpan.className = 'reading-value';
            valueSpan.textContent = reading.value;

            li.appendChild(timeSpan);
            li.appendChild(valueSpan);

            this.elements.readingsList.appendChild(li);
        });

        // Scroll automático para o final
        this.elements.readingsList.scrollTop = this.elements.readingsList.scrollHeight;

        // Atualiza contador
        if (this.elements.readingsCount) {
            this.elements.readingsCount.textContent = this.recentReadings.length;
        }
    }

    /**
     * Retorna a classe CSS baseada no tipo de leitura.
     * @param {string} reading - Leitura da balança
     * @returns {string} Classe CSS
     * @private
     */
    _getReadingClass(reading) {
        if (reading === '000000') {
            return 'reading-empty';
        } else if (reading === 'IIIIII') {
            return 'reading-unstable';
        } else {
            return 'reading-weight';
        }
    }

    /**
     * Adiciona um peso capturado à lista de exibição.
     * @param {Object} record - Registro do peso capturado
     * @private
     */
    _addCapturedWeight(record) {
        if (!this.elements.capturedList) return;

        // Cria elemento de lista
        const li = document.createElement('li');
        li.className = 'captured-item';

        // Cria span para o tempo
        const timeSpan = document.createElement('span');
        timeSpan.className = 'captured-time';
        timeSpan.textContent = record.timestamp;

        // Cria span para o peso
        const weightSpan = document.createElement('span');
        weightSpan.className = 'captured-weight';
        weightSpan.textContent = `${record.weight}g`;

        li.appendChild(timeSpan);
        li.appendChild(weightSpan);

        // Adiciona no início da lista (mais recente primeiro)
        this.elements.capturedList.insertBefore(li, this.elements.capturedList.firstChild);

        // Anima a entrada
        li.classList.add('new-item');
        setTimeout(() => li.classList.remove('new-item'), 500);

        // Atualiza contador
        if (this.elements.capturedCount) {
            const count = this.stateMachine.getCapturedWeights().length;
            this.elements.capturedCount.textContent = count;
        }
    }

    /**
     * Atualiza o display de leitura atual.
     * @param {string} reading - Leitura atual
     * @param {string} state - Estado atual da FSM
     * @private
     */
    _updateCurrentReading(reading, state) {
        if (!this.elements.currentReading) return;

        // Atualiza o texto
        this.elements.currentReading.textContent = reading;

        // Remove classes anteriores
        this.elements.currentReading.classList.remove(
            'reading-empty',
            'reading-unstable',
            'reading-weight'
        );

        // Adiciona classe apropriada
        this.elements.currentReading.classList.add(this._getReadingClass(reading));
    }

    /**
     * Atualiza o indicador de estado na UI.
     * @param {string} state - Estado atual
     * @private
     */
    _updateStateDisplay(state) {
        if (this.elements.stateIndicator) {
            // Remove classes anteriores
            this.elements.stateIndicator.classList.remove(
                'state-sem-peso',
                'state-estabilizando',
                'state-pesando'
            );

            // Adiciona classe do estado atual
            const stateClass = `state-${state.toLowerCase().replace('_', '-')}`;
            this.elements.stateIndicator.classList.add(stateClass);
        }

        if (this.elements.stateText) {
            // Traduz o estado para exibição
            const stateLabels = {
                [States.SEM_PESO]: '⚪ SEM PESO',
                [States.ESTABILIZANDO]: '🟡 ESTABILIZANDO',
                [States.PESANDO]: '🟢 PESANDO'
            };

            this.elements.stateText.textContent = stateLabels[state] || state;
        }
    }

    /**
     * Para a aplicação.
     */
    stop() {
        if (this.simulator) {
            this.simulator.stop();
        }
        console.log('🛑 Aplicação parada');
    }

    /**
     * Reseta a aplicação.
     */
    reset() {
        // Limpa leituras recentes
        this.recentReadings = [];
        this._renderReadingsList();

        // Reseta a máquina de estados
        if (this.stateMachine) {
            this.stateMachine.reset();
        }

        // Limpa lista de capturas na UI
        if (this.elements.capturedList) {
            this.elements.capturedList.innerHTML = '';
        }

        // Atualiza contadores
        if (this.elements.capturedCount) {
            this.elements.capturedCount.textContent = '0';
        }

        console.log('🔄 Aplicação resetada');
    }
}

// Inicializa a aplicação quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    // Cria instância global para debug
    window.app = new ScaleApp({
        maxReadings: 20,
        intervalMs: 100
    });

    // Inicializa
    window.app.init();
});
