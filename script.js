document.addEventListener('DOMContentLoaded', () => {
    const numberLineDisplay = document.getElementById('numberLineDisplay');
    const numberPointsContainer = document.getElementById('numberPointsContainer');
    const jumpSvg = document.getElementById('jumpSvg');
    const num1Span = document.getElementById('num1Span');
    const num2Span = document.getElementById('num2Span');
    const resultSpan = document.getElementById('resultSpan');
    const calculateBtn = document.getElementById('calculateBtn');
    const countByTensCheckbox = document.getElementById('countByTensCheckbox');

    const num1PillValue = document.getElementById('num1PillValue');
    const num2PillValue = document.getElementById('num2PillValue');

    const maxLineNumber = 200; // La línea se genera hasta este número (configurable)
    const numSpacing = 40; // Espaciado en píxeles entre cada unidad en la línea
    const lineHeightY = 50; // Matches CSS .line top position
    const paddingLeft = 20; // Padding inicial a la izquierda del 0
    const paddingRight = 20; // Padding al final de la línea
    const arrowTipOffset = 4; // Distancia desde el final del arco para que la punta de la flecha toque la línea

    let currentNum1 = parseInt(num1PillValue.textContent);
    let currentNum2 = parseInt(num2PillValue.textContent);

    // Generar los números y marcas de la línea numérica
    function generateNumberLine() {
        const totalWidth = paddingLeft + (maxLineNumber * numSpacing) + paddingRight;
        numberPointsContainer.style.width = `${totalWidth}px`;

        // Ensure the line itself is as wide as the container
        const lineElement = numberLineDisplay.querySelector('.line');
        if (lineElement) {
            lineElement.style.width = `${totalWidth}px`;
        }

        for (let i = 0; i <= maxLineNumber; i++) {
            const numPoint = document.createElement('div');
            numPoint.className = 'number-point';
            numPoint.id = `num-point-${i}`;
            numPoint.style.left = `${paddingLeft + (i * numSpacing)}px`;

            const lineMark = document.createElement('div');
            lineMark.className = 'line-mark';
            numPoint.appendChild(lineMark);

            // Mostrar todos los números
            const numText = document.createElement('span');
            numText.textContent = i;

            if (i % 10 === 0) {
                numText.classList.add('major-number');
            } else {
                numText.classList.add('minor-number');
            }

            numPoint.appendChild(numText);

            numberPointsContainer.appendChild(numPoint);
        }
    }

    // Calcular la posición X en el SVG para un número dado
    function getXPosition(number) {
        return paddingLeft + (number * numSpacing);
    }

    // Limpiar estilos y SVG anteriores
    function clearPreviousState() {
        document.querySelectorAll('.number-point').forEach(point => {
            const span = point.querySelector('span');
            if (span) {
                span.classList.remove('circled', 'boxed');
                // Remove inline styles that might have been added by old logic
                span.removeAttribute('style');
            }
        });

        // Remove all dynamic paths and text (jumps)
        const elementsToRemove = jumpSvg.querySelectorAll('path, text');
        elementsToRemove.forEach(el => el.remove());
        resultSpan.classList.remove('pulse-animation');
    }

    // Función para dibujar y animar un solo salto
    async function drawJumpArc(startX, endX, jumpLabel, duration = 600) {
        return new Promise(resolve => {
            const arcPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const controlPointX = (startX + endX) / 2;
            const arcHeight = 25; // Altura fija para cada arco

            // Ajustar los puntos de inicio/fin del arco para que la flecha aterrice en la línea
            const arcStartPointY = lineHeightY - arrowTipOffset;
            const arcEndPointY = lineHeightY - arrowTipOffset;
            const controlPointY = lineHeightY - arcHeight - arrowTipOffset;

            arcPath.setAttribute('d', `M${startX},${arcStartPointY} Q${controlPointX},${controlPointY} ${endX},${arcEndPointY}`);
            arcPath.setAttribute('marker-end', 'url(#arrowhead)');
            jumpSvg.appendChild(arcPath);

            const length = arcPath.getTotalLength();
            arcPath.style.transition = 'none';
            arcPath.style.strokeDasharray = `${length} ${length}`;
            arcPath.style.strokeDashoffset = length;
            arcPath.getBoundingClientRect();
            arcPath.style.transition = `stroke-dashoffset ${duration / 1000}s cubic-bezier(0.25, 1, 0.5, 1)`;
            arcPath.style.strokeDashoffset = '0';

            // Añadir la etiqueta del salto
            const textElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            const labelX = (startX + endX) / 2;
            const labelY = lineHeightY - arcHeight - 10 - arrowTipOffset; // Position above arc
            textElement.setAttribute('x', labelX);
            textElement.setAttribute('y', labelY);
            textElement.textContent = jumpLabel;
            jumpSvg.appendChild(textElement);

            setTimeout(() => {
                textElement.style.opacity = '1';
            }, duration * 0.7);

            setTimeout(resolve, duration);
        });
    }

    async function performCalculationAnimation() {
        calculateBtn.disabled = true;
        clearPreviousState(); // Limpia los saltos y resaltados viejos, pero mantiene el inicial de num1

        const num1 = currentNum1;
        const num2 = currentNum2;
        const countByTens = countByTensCheckbox.checked;

        const result = num1 + num2;

        if (result > maxLineNumber) {
            alert(`¡La suma (${result}) se sale de la recta numérica actual! Intenta con números más pequeños.`);
            calculateBtn.disabled = false;
            // Volver a resaltar solo el num1 si la suma excede el límite
            const startPointElement = document.getElementById(`num-point-${num1}`);
            if (startPointElement && startPointElement.querySelector('span')) {
                startPointElement.querySelector('span').classList.add('circled');
            }
            return;
        }

        num1Span.textContent = num1;
        num2Span.textContent = num2;
        resultSpan.textContent = result;

        // Resaltar el primer número ANTES de la animación (ya debería estar, pero para asegurar)
        const startPointElement = document.getElementById(`num-point-${num1}`);
        if (startPointElement && startPointElement.querySelector('span')) {
            startPointElement.querySelector('span').classList.add('circled');
        }

        let jumpsToPerform = []; // Almacena el valor de cada salto (1 o 10)

        // Lógica para determinar si son saltos de 1 en 1 o de 10 en 10
        if (num2 <= 10 || !countByTens) { // Si num2 es pequeño O "contar por decenas" no está marcado
            for (let i = 0; i < num2; i++) {
                jumpsToPerform.push(1); // Siempre saltos de 1 en 1
            }
        } else { // num2 es grande y "contar por decenas" está marcado
            let tempNum2 = num2;
            while (tempNum2 >= 10) {
                jumpsToPerform.push(10);
                tempNum2 -= 10;
            }
            if (tempNum2 > 0) { // Añadir el resto si no es un múltiplo exacto de 10
                jumpsToPerform.push(tempNum2);
            }
        }

        let currentNum = num1;
        for (let i = 0; i < jumpsToPerform.length; i++) {
            const stepValue = jumpsToPerform[i];
            const startX = getXPosition(currentNum);
            currentNum += stepValue;
            const endX = getXPosition(currentNum);

            // La etiqueta del arco debe ser 1, 2, 3... (para saltos de unidad)
            // O el valor del salto (10, 20, etc.) para saltos de decena.
            let arcLabel = (jumpsToPerform.length === num2 && stepValue === 1) ? (i + 1).toString() : stepValue.toString();

            await drawJumpArc(startX, endX, arcLabel);
        }

        // Al finalizar todos los saltos, limpiar 'circled' y aplicar 'boxed'
        // El número de inicio mantiene su círculo, los intermedios no deberían tenerlo.
        // Solo quitamos el "circled" del último número temporal si era un paso intermedio.
        // El número inicial (num1) debe conservar su círculo.
        const num1Element = document.getElementById(`num-point-${num1}`);
        if (num1Element && num1Element.querySelector('span')) {
            num1Element.querySelector('span').classList.add('circled'); // Asegurar que el inicio siempre esté marcado
        }

        const finalPointElement = document.getElementById(`num-point-${result}`);
        if (finalPointElement && finalPointElement.querySelector('span')) {
            // Si el resultado es igual al número inicial (num2=0), no quitamos 'circled' para añadir 'boxed'.
            // Simplemente se quedaría como 'circled'.
            if (result !== num1) {
                finalPointElement.querySelector('span').classList.remove('circled');
            }
            finalPointElement.querySelector('span').classList.add('boxed');
        }

        scrollToNumber(result);
        resultSpan.classList.add('pulse-animation');
        calculateBtn.disabled = false;
    }

    // Desplaza el contenedor para que el número especificado esté lo más centrado posible
    function scrollToNumber(number) {
        const targetX = getXPosition(number);
        const containerWidth = numberLineDisplay.offsetWidth;
        const scrollAmount = targetX - (containerWidth / 2) + (numSpacing / 2);

        const maxScrollLeft = numberPointsContainer.scrollWidth - containerWidth;
        const finalScroll = Math.max(0, Math.min(scrollAmount, maxScrollLeft));

        numberLineDisplay.scrollTo({
            left: finalScroll,
            behavior: 'smooth'
        });
    }

    // Ajustar el viewBox del SVG según el ancho real de la línea de números
    function adjustSvgViewBox() {
        const newWidth = numberPointsContainer.scrollWidth;
        jumpSvg.setAttribute('viewBox', `0 0 ${newWidth} ${jumpSvg.clientHeight}`);
        jumpSvg.style.width = `${newWidth}px`;
    }

    // --- Lógica para las píldoras interactivas ---
    function updatePillValue(target, increment) {
        let valueElement, currentVal;
        if (target === 'num1') {
            valueElement = num1PillValue;
            currentVal = currentNum1;
        } else { // num2
            valueElement = num2PillValue;
            currentVal = currentNum2;
        }

        let newValue = currentVal + increment;

        // Rangos de validación
        const minVal = 0;
        const maxValNum1 = maxLineNumber - (currentNum2 || 0);
        const maxValNum2 = maxLineNumber - (currentNum1 || 0);

        let valid = false;
        if (target === 'num1') {
            valid = (newValue >= minVal && newValue <= maxValNum1);
        } else {
            valid = (newValue >= minVal && newValue <= maxValNum2);
        }

        if (valid) {
            valueElement.classList.remove('animate-change');
            void valueElement.offsetWidth;
            valueElement.classList.add('animate-change');

            valueElement.textContent = newValue;
            if (target === 'num1') {
                currentNum1 = newValue;
                // Al cambiar num1, limpiamos todo y solo resaltamos num1
                clearPreviousState();
                updateNumberLineHighlight(currentNum1, 'circled');
                scrollToNumber(currentNum1);
            } else {
                currentNum2 = newValue;
            }
            num1Span.textContent = currentNum1;
            num2Span.textContent = currentNum2;
            resultSpan.textContent = currentNum1 + currentNum2;
        }
        setTimeout(() => {
            valueElement.classList.remove('animate-change');
        }, 200);
    }

    document.querySelectorAll('.pill-btn').forEach(button => {
        button.addEventListener('click', (event) => {
            const target = event.target.dataset.target;
            const increment = event.target.classList.contains('plus-btn') ? 1 : -1;
            updatePillValue(target, increment);
        });
    });

    // Función para resaltar un número en la línea (usado para num1 al cambiar la píldora)
    function updateNumberLineHighlight(number, className) {
        document.querySelectorAll('.number-point').forEach(point => {
            const span = point.querySelector('span');
            if (span) {
                span.classList.remove('circled', 'boxed');
                span.removeAttribute('style');
            }
        });
        const targetElement = document.getElementById(`num-point-${number}`);
        if (targetElement && targetElement.querySelector('span')) {
            targetElement.querySelector('span').classList.add(className);
        }
    }


    // Inicializar y ajustar
    generateNumberLine();

    // Ocultar opción de decenas si el rango es pequeño
    if (maxLineNumber <= 20) {
        const checkboxContainer = countByTensCheckbox.closest('.checkbox-control');
        if (checkboxContainer) {
            checkboxContainer.style.display = 'none';
        }
    }

    window.addEventListener('resize', adjustSvgViewBox);
    adjustSvgViewBox();

    // Asignar evento al botón de calcular
    calculateBtn.addEventListener('click', performCalculationAnimation);

    // Ejecutar la suma inicial (4 + 5 = 9) al cargar la página
    // Asegurarse de que los spans de la ecuación reflejen los valores iniciales de las píldoras
    num1Span.textContent = currentNum1;
    num2Span.textContent = currentNum2;
    resultSpan.textContent = currentNum1 + currentNum2;
    updateNumberLineHighlight(currentNum1, 'circled'); // Resalta el 4 inicialmente
    scrollToNumber(currentNum1); // Centra en el 4

    // --- Dark Mode Logic ---
    const themeToggleBtn = document.getElementById('themeToggle');
    const body = document.body;

    // Check localStorage for saved preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        body.classList.add('dark-mode');
        themeToggleBtn.textContent = '☀️';
    }

    themeToggleBtn.addEventListener('click', () => {
        body.classList.toggle('dark-mode');
        const isDark = body.classList.contains('dark-mode');

        // Update icon
        themeToggleBtn.textContent = isDark ? '☀️' : '🌙';

        // Save preference
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });
});