let chart;
let pokemonData = [];

async function loadPokemon(){
    pokemonData = [];

    const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=11");
    const data = await response.json();

    for(const pokemon of data.results){
        const detail = await fetch(pokemon.url);
        const info = await detail.json();

        pokemonData.push({
            name: info.name,
            height: info.height,
            weight: info.weight,
            baseExperience: info.base_experience
        });
    }

    createTable();
    createChart();
    createKPIs();
    
    // CORRECCIÓN 1: Llamar a la función con IA correcta de forma asíncrona
    await generatePokemonAnalysis(); 
}

/* =======================
   TABLA
======================= */
function createTable(){
    const tbody = document.querySelector("#pokemonTable tbody");
    tbody.innerHTML = "";

    pokemonData.forEach(p => {
        tbody.innerHTML += `
        <tr>
            <td>${p.name}</td>
            <td>${p.height}</td>
            <td>${p.weight}</td>
        </tr>
        `;
    });
}

/* =======================
   GRAFICO
======================= */
function createChart(){
    const labels = pokemonData.map(p => p.name);
    const weights = pokemonData.map(p => p.weight);

    if(chart){
        chart.destroy();
    }

    chart = new Chart(
        document.getElementById("pokemonChart"),
        {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Peso de Pokémon",
                    data: weights,
                    backgroundColor: "#ffd900"
                }]
            },
            options: {
                responsive: true
            }
        }
    );
}

/* =======================
   KPI's
======================= */
function createKPIs(){
    const total = pokemonData.length;
    const weights = pokemonData.map(p => p.weight);
    const avg = weights.reduce((a, b) => a + b, 0) / total;
    const max = Math.max(...weights);
    const min = Math.min(...weights);

    document.getElementById("totalPokemon").innerText = total;
    document.getElementById("avgWeight").innerText = avg.toFixed(2);
    document.getElementById("maxWeight").innerText = max;

    const minEl = document.getElementById("minWeight");
    if(minEl) minEl.innerText = min;
}

/* =======================
   ANÁLISIS INTELIGENTE (IA)
======================= */
async function generatePokemonAnalysis() {
    const labels = pokemonData.map(p => p.name);
    const weights = pokemonData.map(p => p.weight);
    const heights = pokemonData.map(p => p.height || "N/A");

    // NOTA: Recuerda manejar con cuidado tus API Keys en entornos de producción
    const API_KEY = "BORRADA";
    const resultElement = document.getElementById("analysis"); 

    try {
        resultElement.innerText = "La IA está analizando los datos del Pokédex...";

        const prompt = `
        Eres un Profesor Pokémon y analista biológico experto en el mundo Pokémon.

        IMPORTANTE:
        - Analiza únicamente la información proporcionada.
        - Usa español profesional y entusiasta.
        - No inventes datos o Pokémon inexistentes.
        - Resume el análisis entre 5 y 8 líneas.
        - No uses emojis.
        - Mantén coherencia científica/ficticia del universo Pokémon.
        - Habla sobre la diversidad física del grupo.
        - Menciona al Pokémon que destaca por su peso.
        - Incluye una conclusión breve sobre el grupo analizado.

        DATOS DEL POKÉDEX:
        Pokémon obtenidos de la API: ${labels.join(", ")}
        Pesos correspondientes: ${weights.join(", ")}
        Alturas correspondientes: ${heights.join(", ")}

        Genera un reporte estructurado con:
        1. Tendencia general del tamaño/peso del grupo.
        2. Pokémon líder en masa corporal (mayor peso).
        3. Análisis de la dispersión o heterogeneidad de los datos.
        4. Conclusión científica breve para la investigación Pokémon.
        `;

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "meta-llama/llama-3-8b-instruct",
                messages: [
                    {
                        role: "user",
                        content: prompt
                    }
                ]
            })
        });

        if (!response.ok) {
            throw new Error(`Error en el servidor OpenRouter: ${response.status}`);
        }

        const result = await response.json();

        if (result.choices && result.choices[0] && result.choices[0].message) {
            resultElement.innerText = result.choices[0].message.content;
        } else {
            throw new Error("Estructura de respuesta inesperada.");
        }

    } catch (error) {
        console.error(error);
        resultElement.innerText = "Error IA: " + error.message;
    }
}

/* =======================
   EXPORT EXCEL
======================= */
function exportExcel(){
    const wb = XLSX.utils.book_new();

    /* HOJA 1: TABLA POKÉMON */
    const table = document.getElementById("pokemonTable");
    const ws1 = XLSX.utils.table_to_sheet(table);
    XLSX.utils.book_append_sheet(wb, ws1, "Pokemon");

    /* HOJA 2: RESUMEN KPI */
    const weights = pokemonData.map(p => p.weight);
    const avg = weights.reduce((a, b) => a + b, 0) / weights.length;
    const max = Math.max(...weights);
    const min = Math.min(...weights);

    const summaryData = [
        ["Indicador", "Valor"],
        ["Total Pokémon", pokemonData.length],
        ["Peso Promedio", avg.toFixed(2)],
        ["Peso Máximo", max],
        ["Peso Mínimo", min]
    ];

    const ws2 = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, ws2, "Resumen");

    /* HOJA 3: ANÁLISIS IA */
    // CORRECCIÓN 2: Fallback por si el texto aún se está generando o viene vacío
    const analysisText = document.getElementById("analysis").innerText || "Análisis no disponible.";
    const promptText = `ANÁLISIS GENERADO POR IA\n\n${analysisText}`;

    const ws3 = XLSX.utils.aoa_to_sheet([
        ["Reporte de Inteligencia Artificial"],
        [""],
        [promptText]
    ]);
    XLSX.utils.book_append_sheet(wb, ws3, "Analisis IA");

    /* DESCARGA */
    XLSX.writeFile(wb, "Dashboard_Pokemon_IA.xlsx");
}

/* =======================
   EXPORT PDF
======================= */
async function generatePDF(){
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text("Dashboard Inteligente Pokémon", 20, 20);

    doc.setFontSize(11);
    doc.text("Universidad Cristiana de las Asambleas de Dios", 20, 30);

    let y = 45;

    pokemonData.forEach(p => {
        doc.text(`${p.name} | Altura: ${p.height} | Peso: ${p.weight}`, 20, y);
        y += 8;
    });

    y += 10;

    // CORRECCIÓN 3: Asegurar un string válido antes de aplicar splitTextToSize
    const analysis = document.getElementById("analysis").innerText || "Análisis no disponible.";
    const lines = doc.splitTextToSize(analysis, 170);

    doc.text(lines, 20, y);
    doc.text("Reporte generado automáticamente", 20, 280);

    doc.save("ReportePokemon.pdf");
}