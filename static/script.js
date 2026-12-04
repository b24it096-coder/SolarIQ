
const form = document.getElementById("predictionForm");
const featureGroups = document.getElementById("featureGroups");
const resultBox = document.getElementById("predictionResult");
const predictButton = document.getElementById("predictButton");

let features = [];

// Information about solar-cell input fields
const fieldDescriptions = {
    Cell_architecture:
        "Describes the arrangement of layers in a solar cell. Common options are n-i-p and p-i-n.",

    ETL_stack_sequence:
        "Electron Transport Layer (ETL) helps electrons move through the solar cell.",

    Perovskite_composition_short_form:
        "Represents the chemical composition of the perovskite absorber material.",

    Perovskite_additives_compounds:
        "Additional compounds used during fabrication to improve the properties of the perovskite layer.",

    Perovskite_thickness:
        "The thickness of the perovskite absorber layer, generally measured in nanometres (nm).",

    Perovskite_deposition_solvents:
        "Solvents used to prepare and deposit the perovskite absorber layer.",

    Perovskite_deposition_thermal_annealing_temperature:
        "The temperature used during heating to improve the formation and quality of the perovskite layer.",

    Perovskite_deposition_thermal_annealing_time:
        "The duration for which the perovskite layer is heated during fabrication.",

    HTL_stack_sequence:
        "Hole Transport Layer (HTL) helps holes move through the solar cell.",

    Backcontact_stack_sequence:
        "The material used as the electrical contact at the back of the solar cell."
};

// Common values taken from the Solar Cell dataset
const options = {
    Cell_architecture: [
        "nip", "pin"
    ],

    ETL_stack_sequence: [
        "TiO2-c | TiO2-mp",
        "TiO2-c",
        "PCBM-60",
        "PCBM-60 | BCP",
        "SnO2-np",
        "C60 | BCP",
        "SnO2-c",
        "ZnO-c",
        "C60"
    ],

    Perovskite_composition_short_form: [
        "MAPbI",
        "CsFAMAPbBrI",
        "FAMAPbBrI",
        "FAMAPbI",
        "CsPbBrI",
        "MAPbBrI",
        "CsFAPbBrI",
        "CsPbI",
        "CsPbBr"
    ],

    Perovskite_additives_compounds: [
        "Cl",
        "Undoped",
        "Unknown",
        "5-AVAI",
        "SnF2",
        "HI",
        "Rb",
        "Pb(SCN)2",
        "Acetate",
        "KI",
        "PbCl2",
        "NH4Cl"
    ],

    Perovskite_thickness: [
        "150", "200", "250", "280", "300",
        "320", "350", "380", "400", "450",
        "500", "550", "600"
    ],

    Perovskite_deposition_solvents: [
        "DMF; DMSO",
        "DMF",
        "DMF >> IPA",
        "DMSO; GBL",
        "DMF; DMSO >> IPA",
        "DMSO",
        "GBL",
        "DMF >> none",
        "none",
        "DMF >> Methanol"
    ],

    Perovskite_deposition_thermal_annealing_temperature: [
    "100.0", "100", "150.0", "90.0",
    "70.0 >> 70.0", "70.0 >> 100.0",
    "65; 100", "120.0", "Unknown",
    "100.0 >> 100.0", "110.0", "95.0",
    "70.0", "105.0", "80.0", "130.0"
],

Perovskite_deposition_thermal_annealing_time: [
    "10.0", "60.0", "30.0", "20.0",
    "15.0", "5.0", "45.0", "90.0",
    "120.0", "40.0", "Unknown", "2.0",
    "50.0", "1.0"
],

    HTL_stack_sequence: [
        "Spiro-MeOTAD",
        "PEDOT:PSS",
        "none",
        "PTAA",
        "NiO-c",
        "P3HT",
        "NiO-np",
        "CuSCN",
        "NiO",
        "NiMgLiO"
    ],

    Backcontact_stack_sequence: [
        "Au",
        "Ag",
        "Al",
        "Carbon",
        "MoO3 | Ag",
        "Cu",
        "Ca | Al",
        "MoO3 | Al",
        "MoO3 | Au",
        "ITO"
    ]
};

const groups = [
    {
        title: "01. Device Structure",
        description: "Choose how the solar cell is arranged.",
        fields: ["Cell_architecture"]
    },
    {
        title: "02. Electron Transport Layer",
        description: "Select the material that transports electrons.",
        fields: ["ETL_stack_sequence"]
    },
    {
        title: "03. Perovskite Absorber Layer",
        description: "Choose the absorber composition and its processing details.",
        fields: [
            "Perovskite_composition_short_form",
            "Perovskite_additives_compounds",
            "Perovskite_thickness",
            "Perovskite_deposition_solvents",
            "Perovskite_deposition_thermal_annealing_temperature",
            "Perovskite_deposition_thermal_annealing_time"
        ]
    },
    {
        title: "04. Hole Transport Layer",
        description: "Choose the material that transports holes.",
        fields: ["HTL_stack_sequence"]
    },
    {
        title: "05. Back Contact",
        description: "Select the solar cell's back contact material.",
        fields: ["Backcontact_stack_sequence"]
    }
];

function makeLabel(name) {
    return name
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function createField(name) {
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";

    const label = document.createElement("label");
    label.textContent = makeLabel(name);
    label.htmlFor = name;
    label.title = fieldDescriptions[name] || "Information about this input field.";
    const help = document.createElement("span");
    help.className = "input-help";
    help.textContent = " ⓘ";
    help.title = fieldDescriptions[name] || "Information about this input field.";
    label.appendChild(help);

    const select = document.createElement("select");
    select.id = name;
    select.name = name;
    select.className = "feature-input";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose " + makeLabel(name);
    select.appendChild(placeholder);

    options[name].forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent =
            name === "Perovskite_thickness"
                ? value
                : value;

        select.appendChild(option);
    });

    const unknown = document.createElement("option");
    unknown.value = "";
    unknown.textContent = "Not sure / Leave blank";
    select.appendChild(unknown);

    wrapper.appendChild(label);
    wrapper.appendChild(select);

    return wrapper;
}

async function loadFeatures() {
    try {
        const response = await fetch("/api/model-info");

        if (!response.ok) {
            throw new Error("Could not load model information.");
        }

        const info = await response.json();
        features = info.features || [];

        const missing = Object.keys(options).filter(
            name => !features.includes(name)
        );

        if (missing.length > 0) {
            throw new Error(
                "Some input fields are missing from the trained model."
            );
        }

        featureGroups.innerHTML = "";

        groups.forEach(group => {
            const section = document.createElement("div");
            section.className = "form-group";

            const heading = document.createElement("h3");
            heading.textContent = group.title;

            const description = document.createElement("p");
            description.className = "form-description";
            description.textContent = group.description;

            const grid = document.createElement("div");
            grid.className = "form-grid";

            group.fields.forEach(field => {
                grid.appendChild(createField(field));
            });

            section.appendChild(heading);
            section.appendChild(description);
            section.appendChild(grid);

            featureGroups.appendChild(section);
        });

    } catch (error) {
        featureGroups.textContent = error.message;
    }
}

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const inputData = {};

    // Keep all 25 features expected by the trained model.
    // Only the 10 visible fields receive selected values.
    features.forEach(name => {
        const input = document.getElementById(name);

        if (!input || input.value === "") {
            inputData[name] = null;
        } else if (name === "Perovskite_thickness") {
            inputData[name] = Number(input.value);
        } else {
            inputData[name] = input.value;
        }
    });

    predictButton.disabled = true;
    predictButton.textContent = "⏳ Predicting...";

    resultBox.style.display = "block";
    resultBox.textContent = "SolarIQ is analyzing your configuration...";

    try {
        const response = await fetch("/api/predict", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(inputData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Prediction failed.");
        }

        resultBox.innerHTML = `
            <h2>☀ Your SolarIQ Prediction</h2>
            <div class="result-number">
                ${Number(result.predicted_pce).toFixed(2)}%
            </div>
            <p>Predicted Power Conversion Efficiency</p>
            <p class="result-note">
                Estimate generated by your trained machine-learning model.
                Unspecified inputs were handled automatically.
            </p>
        `;

    } catch (error) {
        resultBox.textContent = "⚠ " + error.message;
    } finally {
        predictButton.disabled = false;
        predictButton.textContent = "✨ Predict Solar Efficiency";
    }
});

loadFeatures();

async function loadDatasetInsights() {
    try {
        const response = await fetch("/api/insights");
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to load insights");
        }

        document.getElementById("totalRows").textContent =
            data.total_rows.toLocaleString();

        document.getElementById("averagePce").textContent =
            data.average_pce + "%";

        document.getElementById("medianPce").textContent =
            data.median_pce + "%";

        document.getElementById("maximumPce").textContent =
            data.maximum_pce + "%";

        // PCE distribution chart
        new Chart(document.getElementById("pceChart"), {
            type: "bar",
            data: {
                labels: data.distribution.map(item => item.range),
                datasets: [{
                    label: "Number of Solar Cells",
                    data: data.distribution.map(item => item.count),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });

        function createMaterialChart(canvasId, items) {
            new Chart(document.getElementById(canvasId), {
                type: "bar",
                data: {
                    labels: items.map(item => item.name),
                    datasets: [{
                        label: "Number of Records",
                        data: items.map(item => item.count),
                        borderWidth: 1
                    }]
                },
                options: {
                    indexAxis: "y",
                    responsive: true,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        x: { beginAtZero: true }
                    }
                }
            });
        }

        createMaterialChart(
            "etlChart",
            data.materials.ETL_stack_sequence
        );

        createMaterialChart(
            "htlChart",
            data.materials.HTL_stack_sequence
        );

        createMaterialChart(
            "backChart",
            data.materials.Backcontact_stack_sequence
        );

    } catch (error) {
        document.getElementById("insightsError").textContent =
            "Could not load dataset insights: " + error.message;

        console.error(error);
    }
}

loadDatasetInsights();

async function loadFeatureImportance() {
    try {
        const response = await fetch("/api/feature-importance");
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to load feature importance");
        }

        new Chart(
            document.getElementById("featureImportanceChart"),
            {
                type: "bar",
                data: {
                    labels: data.features.map(item =>
                        item.feature.replaceAll("_", " ")
                    ),
                    datasets: [{
                        label: "Importance (%)",
                        data: data.features.map(item => item.importance),
                        borderWidth: 1
                    }]
                },
                options: {
                    indexAxis: "y",
                    responsive: true,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: "Importance (%)"
                            }
                        }
                    }
                }
            }
        );

    } catch (error) {
        console.error("Feature Importance Error:", error);
    }
}

loadFeatureImportance();

// ======================================
// SOLARIQ: SOLAR CELL COMPARISON
// ======================================

const compareButton = document.getElementById("compareButton");
const compareResult = document.getElementById("comparisonResult");

function createComparisonField(name, cell) {
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";

    const label = document.createElement("label");
    label.textContent = makeLabel(name);
    label.htmlFor = `compare${cell}_${name}`;
    const help = document.createElement("span");
    help.className = "input-help";
    help.textContent = " ⓘ";
    help.title = fieldDescriptions[name] || "Information about this input field.";

    label.appendChild(help);

    const select = document.createElement("select");
    select.id = `compare${cell}_${name}`;
    select.className = "feature-input";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose " + makeLabel(name);
    select.appendChild(placeholder);

    options[name].forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
    });

    const unknown = document.createElement("option");
    unknown.value = "";
    unknown.textContent = "Not sure / Leave blank";
    select.appendChild(unknown);

    wrapper.appendChild(label);
    wrapper.appendChild(select);

    return wrapper;
}


// Create dropdowns for both solar cells
async function loadComparisonFields() {
    try {
        const response = await fetch("/api/model-info");
        const info = await response.json();

        if (!response.ok) {
            throw new Error("Could not load comparison fields.");
        }

        ["A", "B"].forEach(cell => {
            const container = document.getElementById(
                cell === "A" ? "compareFeaturesA" : "compareFeaturesB"
            );

            container.innerHTML = "";

            groups.forEach(group => {
                const section = document.createElement("div");
                section.className = "form-group";

                const heading = document.createElement("h4");
                heading.textContent = group.title;

                const grid = document.createElement("div");
                grid.className = "form-grid";

                group.fields.forEach(field => {
                    if (info.features.includes(field)) {
                        grid.appendChild(
                            createComparisonField(field, cell)
                        );
                    }
                });

                section.appendChild(heading);
                section.appendChild(grid);
                container.appendChild(section);
            });
        });

    } catch (error) {
        document.getElementById("compareFeaturesA").textContent =
            error.message;

        document.getElementById("compareFeaturesB").textContent =
            error.message;
    }
}


// Collect selected inputs for one solar cell
function getComparisonData(cell) {
    const inputData = {};

    features.forEach(name => {
        const input = document.getElementById(
            `compare${cell}_${name}`
        );

        if (!input || input.value === "") {
            inputData[name] = null;
        } else if (name === "Perovskite_thickness") {
            inputData[name] = Number(input.value);
        } else {
            inputData[name] = input.value;
        }
    });

    return inputData;
}


// Compare button action
compareButton.addEventListener("click", async function() {

    const cellA = getComparisonData("A");
    const cellB = getComparisonData("B");

    compareButton.disabled = true;
    compareButton.textContent = "⏳ Comparing...";

    compareResult.style.display = "block";
    compareResult.textContent =
        "SolarIQ is comparing both solar-cell configurations...";

    try {
        const response = await fetch("/api/compare", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                cell_a: cellA,
                cell_b: cellB
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Comparison failed.");
        }

        let winnerMessage = "";

        if (result.winner === "Tie") {
            winnerMessage = "Both solar cells have equal predicted PCE.";
        } else {
            winnerMessage =
                result.winner + " has the higher predicted efficiency!";
        }

        compareResult.innerHTML = `
            <h2>☀ SolarIQ Comparison Results</h2>

            <div class="comparison-cards">

                <div class="comparison-card">
                    <h3>Solar Cell A</h3>
                    <div class="result-number">
                        ${result.cell_a_pce.toFixed(2)}%
                    </div>
                    <p>Predicted PCE</p>
                </div>

                <div class="comparison-card">
                    <h3>Solar Cell B</h3>
                    <div class="result-number">
                        ${result.cell_b_pce.toFixed(2)}%
                    </div>
                    <p>Predicted PCE</p>
                </div>

            </div>

            <h3 class="comparison-winner">
                🏆 ${winnerMessage}
            </h3>

            <p>
                Difference in predicted PCE:
                <strong>${result.difference.toFixed(2)}%</strong>
            </p>

            <p class="result-note">
                Results are estimates generated by the trained
                machine-learning model.
            </p>
        `;

    } catch (error) {
        compareResult.textContent = "⚠ " + error.message;

    } finally {
        compareButton.disabled = false;
        compareButton.textContent = "⚖ Compare Solar Cells";
    }
});

loadComparisonFields();
