/**
 * scaleSimulator.js
 * 
 * Simulador de balança eletrônica.
 * 
 * SOLID - Single Responsibility Principle:
 * Esta classe tem apenas uma responsabilidade: simular leituras de uma balança
 * e emitir os valores através de um callback.
 * 
 * SOLID - Dependency Inversion Principle:
 * O simulador não depende de implementações concretas de UI, ele apenas
 * notifica através de callbacks, permitindo desacoplamento.
 */

/**
 * Classe que simula uma balança eletrônica com controle por teclado.
 * 
 * Estados possíveis:
 * - "000000" : Nenhum peso sobre a balança
 * - "IIIIII" : Balança instável
 * - "XXXXX" : Peso em gramas (5 dígitos numéricos)
 */
class ScaleSimulator {
    /**
     * @param {Function} onReading - Callback chamado a cada leitura da balança
     * @param {number} intervalMs - Intervalo entre leituras em milissegundos (padrão: 100ms = 10 leituras/segundo)
     */
    constructor(onReading, intervalMs = 100) {
        // Callback para notificar cada leitura
        this.onReading = onReading;
        
        // Intervalo entre leituras
        this.intervalMs = intervalMs;
        
        // Referência ao intervalo para poder parar depois
        this.intervalId = null;
        
        // Estado das teclas pressionadas
        this.keys = {
            i: false,  // Tecla I (instabilidade)
            p: false   // Tecla P (pesar)
        };
        
        // Peso atual sendo "pesado" (quando I+P são pressionados)
        this.currentWeight = null;
        
        // Peso mínimo para simulação (acima de 3000g conforme requisito)
        this.minWeight = 3001;
        
        // Peso máximo para simulação
        this.maxWeight = 99999;
    }
    
    /**
     * Inicia a simulação da balança.
     * Configura os listeners de teclado e inicia o intervalo de leituras.
     */
    start() {
        // Configura listeners de teclado
        this._setupKeyboardListeners();
        
        // Inicia o loop de leituras (~10 por segundo)
        this.intervalId = setInterval(() => {
            const reading = this._generateReading();
            
            // Notifica o callback com a leitura atual
            if (this.onReading) {
                this.onReading(reading);
            }
        }, this.intervalMs);
        
        console.log('🔄 Simulador de balança iniciado');
        console.log('📖 Instruções:');
        console.log('   - Sem teclas: 000000 (sem peso)');
        console.log('   - Tecla I: IIIIII (instável)');
        console.log('   - Teclas I + P: Peso aleatório');
    }
    
    /**
     * Para a simulação da balança.
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        
        // Remove listeners de teclado
        this._removeKeyboardListeners();
        
        console.log('⏹️ Simulador de balança parado');
    }
    
    /**
     * Gera uma leitura da balança baseado no estado atual das teclas.
     * @returns {string} Leitura da balança (5 caracteres)
     * @private
     */
    _generateReading() {
        // Se I + P estão pressionados, gera ou mantém um peso
        if (this.keys.i && this.keys.p) {
            // Gera um novo peso apenas se não tiver um peso atual
            if (this.currentWeight === null) {
                this.currentWeight = this._generateRandomWeight();
            }
            return this.currentWeight;
        }
        
        // Se apenas I está pressionado, balança está instável
        if (this.keys.i) {
            // Reseta o peso atual quando volta para instável
            this.currentWeight = null;
            return 'IIIIII';
        }
        
        // Nenhuma tecla pressionada, sem peso
        this.currentWeight = null;
        return '000000';
    }
    
    /**
     * Gera um peso aleatório entre minWeight e maxWeight.
     * @returns {string} Peso formatado com 5 dígitos
     * @private
     */
    _generateRandomWeight() {
        // Gera peso aleatório acima de 3000g
        const weight = Math.floor(
            Math.random() * (this.maxWeight - this.minWeight + 1) + this.minWeight
        );
        
        // Formata com 5 dígitos (padding com zeros à esquerda)
        return weight.toString().padStart(5, '0');
    }
    
    /**
     * Configura os listeners de eventos de teclado.
     * @private
     */
    _setupKeyboardListeners() {
        // Handler para tecla pressionada
        this._keyDownHandler = (event) => {
            const key = event.key.toLowerCase();
            
            if (key === 'i') {
                this.keys.i = true;
            } else if (key === 'p') {
                this.keys.p = true;
            }
        };
        
        // Handler para tecla solta
        this._keyUpHandler = (event) => {
            const key = event.key.toLowerCase();
            
            if (key === 'i') {
                this.keys.i = false;
                // Reseta peso quando solta I
                this.currentWeight = null;
            } else if (key === 'p') {
                this.keys.p = false;
            }
        };
        
        // Adiciona os listeners ao documento
        document.addEventListener('keydown', this._keyDownHandler);
        document.addEventListener('keyup', this._keyUpHandler);
    }
    
    /**
     * Remove os listeners de eventos de teclado.
     * @private
     */
    _removeKeyboardListeners() {
        document.removeEventListener('keydown', this._keyDownHandler);
        document.removeEventListener('keyup', this._keyUpHandler);
    }
}

// Exporta a classe (compatível com módulos ES6 e uso direto no navegador)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ScaleSimulator;
}
