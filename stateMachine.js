/**
 * stateMachine.js
 * 
 * Máquina de Estados Finitos (FSM) para captura de peso.
 * 
 * SOLID - Single Responsibility Principle:
 * Esta classe tem apenas uma responsabilidade: gerenciar transições de estado
 * e capturar pesos válidos.
 * 
 * SOLID - Open/Closed Principle:
 * A máquina é extensível para novos estados através da configuração de transições,
 * sem necessidade de modificar o código existente.
 */

/**
 * Estados possíveis da máquina de estados
 */
const States = {
    SEM_PESO: 'SEM_PESO',           // Balança vazia (000000)
    ESTABILIZANDO: 'ESTABILIZANDO', // Balança instável (IIIIII)
    PESANDO: 'PESANDO'              // Peso sendo registrado
};

/**
 * Classe que implementa a máquina de estados para captura de peso.
 * 
 * Diagrama de transições:
 * 
 * SEM_PESO ──(IIIIII)──> ESTABILIZANDO
 * SEM_PESO ──(peso)───> PESANDO
 * 
 * ESTABILIZANDO ──(000000)──> SEM_PESO
 * ESTABILIZANDO ──(peso)───> PESANDO
 * 
 * PESANDO ──(000000)──> SEM_PESO
 * PESANDO ──(IIIIII)──> ESTABILIZANDO (permite nova pesagem)
 * PESANDO ──(peso)───> PESANDO (mantém, ignora novos pesos)
 */
class WeightStateMachine {
    /**
     * @param {Function} onStateChange - Callback chamado quando o estado muda
     * @param {Function} onWeightCaptured - Callback chamado quando um peso é capturado
     */
    constructor(onStateChange, onWeightCaptured) {
        // Estado inicial: sem peso na balança
        this.currentState = States.SEM_PESO;

        // Peso atualmente registrado (quando em estado PESANDO)
        this.capturedWeight = null;

        // Callbacks para notificações
        this.onStateChange = onStateChange;
        this.onWeightCaptured = onWeightCaptured;

        // Histórico de pesos capturados
        this.capturedWeights = [];
    }

    /**
     * Processa uma leitura da balança e atualiza o estado conforme necessário.
     * @param {string} reading - Leitura da balança (5 caracteres)
     * @returns {Object} Objeto com estado atual e peso capturado (se houver)
     */
    processReading(reading) {
        // Classifica o tipo de leitura
        const readingType = this._classifyReading(reading);

        // Estado anterior para detectar mudanças
        const previousState = this.currentState;

        // Processa a transição baseado no estado atual
        switch (this.currentState) {
            case States.SEM_PESO:
                this._handleSemPeso(readingType, reading);
                break;

            case States.ESTABILIZANDO:
                this._handleEstabilizando(readingType, reading);
                break;

            case States.PESANDO:
                this._handlePesando(readingType, reading);
                break;
        }

        // Notifica mudança de estado se houve
        if (previousState !== this.currentState && this.onStateChange) {
            this.onStateChange(this.currentState, previousState);
        }

        // Retorna informações do estado atual
        return {
            state: this.currentState,
            capturedWeight: this.capturedWeight,
            reading: reading
        };
    }

    /**
     * Classifica uma leitura da balança.
     * @param {string} reading - Leitura da balança
     * @returns {string} Tipo da leitura: 'empty', 'unstable', ou 'weight'
     * @private
     */
    _classifyReading(reading) {
        if (reading === '000000') {
            return 'empty';
        } else if (reading === 'IIIIII') {
            return 'unstable';
        } else {
            return 'weight';
        }
    }

    /**
     * Processa leitura quando está no estado SEM_PESO.
     * @param {string} readingType - Tipo da leitura
     * @param {string} reading - Valor da leitura
     * @private
     */
    _handleSemPeso(readingType, reading) {
        if (readingType === 'unstable') {
            // Balança ficou instável
            this.currentState = States.ESTABILIZANDO;

        } else if (readingType === 'weight') {
            // Peso detectado diretamente (sem instabilidade prévia)
            this.currentState = States.PESANDO;
            this._captureWeight(reading);
        }
        // Se for 'empty', permanece em SEM_PESO
    }

    /**
     * Processa leitura quando está no estado ESTABILIZANDO.
     * @param {string} readingType - Tipo da leitura
     * @param {string} reading - Valor da leitura
     * @private
     */
    _handleEstabilizando(readingType, reading) {
        if (readingType === 'empty') {
            // Balança voltou a ficar vazia
            this.currentState = States.SEM_PESO;

        } else if (readingType === 'weight') {
            // Peso estabilizou! Captura o primeiro peso válido
            this.currentState = States.PESANDO;
            this._captureWeight(reading);
        }
        // Se for 'unstable', permanece em ESTABILIZANDO
    }

    /**
     * Processa leitura quando está no estado PESANDO.
     * @param {string} readingType - Tipo da leitura
     * @param {string} reading - Valor da leitura
     * @private
     */
    _handlePesando(readingType, reading) {
        if (readingType === 'empty') {
            // Peso removido da balança
            this.currentState = States.SEM_PESO;
            this.capturedWeight = null;

        } else if (readingType === 'unstable') {
            // Balança ficou instável - permite nova pesagem
            // Isso acontece quando trocamos de produto rapidamente
            // sem dar chance de voltar para 000000
            this.currentState = States.ESTABILIZANDO;
            this.capturedWeight = null;
        }
        // Se for 'weight', mantém o peso capturado (travamento)
    }

    /**
     * Captura um peso e adiciona ao histórico.
     * @param {string} weight - Peso a ser capturado
     * @private
     */
    _captureWeight(weight) {
        this.capturedWeight = weight;

        // Adiciona ao histórico com timestamp
        const record = {
            weight: weight,
            timestamp: new Date().toLocaleTimeString('pt-BR'),
            id: Date.now()
        };

        this.capturedWeights.push(record);

        // Notifica que um peso foi capturado
        if (this.onWeightCaptured) {
            this.onWeightCaptured(record);
        }
    }

    /**
     * Retorna o histórico de pesos capturados.
     * @returns {Array} Array de registros de peso
     */
    getCapturedWeights() {
        return [...this.capturedWeights];
    }

    /**
     * Reseta a máquina de estados para o estado inicial.
     */
    reset() {
        this.currentState = States.SEM_PESO;
        this.capturedWeight = null;
        this.capturedWeights = [];

        if (this.onStateChange) {
            this.onStateChange(this.currentState, null);
        }
    }
}

// Exporta classes e constantes
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WeightStateMachine, States };
}
