
/* =====================================
   CUSTOMER SEGMENTATION (MALL)
   JAVASCRIPT
===================================== */

/* NAVIGASI MENU */
document.querySelectorAll(".nav").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("show");
        });

        document.getElementById(button.dataset.page).classList.add("show");
        window.scrollTo(0, 0);
    });
});


/* DATA CONTOH PELANGGAN */
const colors = [
    "#6e8fc5", "#d68a65", "#69a99c",
    "#9a83c8", "#d0ad55", "#6d9ac0", "#c77d9c"
];

function randomValue(n) {
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

let data = [];

const groups = [
    [25, 25, 80],
    [32, 80, 82],
    [48, 85, 18],
    [45, 28, 25],
    [22, 55, 50]
];

groups.forEach((group, index) => {
    for (let i = 0; i < 40; i++) {
        let id = index * 40 + i + 1;

        data.push({
            id: id,
            gender: randomValue(id) > 0.5 ? "Female" : "Male",
            age: Math.max(18, Math.round(
                group[0] + (randomValue(id * 2) - 0.5) * 15
            )),
            income: Math.max(
                10, group[1] + (randomValue(id * 3) - 0.5) * 25
            ),
            spending: Math.max(1, Math.min(
                100,
                Math.round(group[2] + (randomValue(id * 5) - 0.5) * 28)
            ))
        });
    }
});


/* STANDARDISASI DATA */
function standardize(rows) {
    const keys = ["age", "income", "spending"];

    let mean = keys.map(key =>
        rows.reduce((sum, row) => sum + row[key], 0) / rows.length
    );

    let std = keys.map((key, j) => {
        let variance = rows.reduce((sum, row) =>
            sum + Math.pow(row[key] - mean[j], 2), 0
        ) / rows.length;

        return Math.sqrt(variance) || 1;
    });

    let points = rows.map(row =>
        keys.map((key, j) => (row[key] - mean[j]) / std[j])
    );

    return { mean, std, points };
}


/* MENGHITUNG JARAK */
function distance(a, b) {
    return a.reduce((sum, value, i) =>
        sum + Math.pow(value - b[i], 2), 0
    );
}


/* ALGORITMA K-MEANS */
function kmeans(rows, k) {
    const normalized = standardize(rows);
    const points = normalized.points;

    let centers = Array.from(
        { length: k },
        (_, i) => points[Math.floor(i * points.length / k)].slice()
    );

    let labels = Array(points.length).fill(0);

    for (let iteration = 0; iteration < 70; iteration++) {

        // Menentukan cluster terdekat
        points.forEach((point, i) => {
            let best = 0;
            let minDistance = Infinity;

            centers.forEach((center, j) => {
                let dist = distance(point, center);

                if (dist < minDistance) {
                    minDistance = dist;
                    best = j;
                }
            });

            labels[i] = best;
        });

        // Menghitung pusat cluster baru
        let sums = centers.map(() => [0, 0, 0]);
        let counts = centers.map(() => 0);

        points.forEach((point, i) => {
            counts[labels[i]]++;

            point.forEach((value, j) => {
                sums[labels[i]][j] += value;
            });
        });

        centers = centers.map((center, j) => {
            if (counts[j] === 0) return center;

            return sums[j].map(value => value / counts[j]);
        });
    }

    return {
        labels,
        centers,
        mean: normalized.mean,
        std: normalized.std
    };
}


/* PENGATURAN MODEL */
let k = 5;
let model;
let charts = {};
let bulk = [];

const $ = id => document.getElementById(id);

function trainModel() {
    k = Number($("k").value);
    model = kmeans(data, k);

    data.forEach((row, i) => {
        row.cluster = model.labels[i];
    });

    updateDashboard();
}

$("apply").addEventListener("click", trainModel);


/* MEMBUAT GRAFIK */
function createChart(id, type, labels, values, color) {
    if (charts[id]) {
        charts[id].destroy();
    }

    charts[id] = new Chart($(id), {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                label: "Jumlah Pelanggan",
                data: values,
                backgroundColor: color
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}


/* UPDATE GRAFIK */
function updateCharts() {

    // Grafik usia
    const ageLabels = ["<25", "25-34", "35-44", "45-54", "55+"];

    const ageValues = [
        data.filter(r => r.age < 25).length,
        data.filter(r => r.age >= 25 && r.age < 35).length,
        data.filter(r => r.age >= 35 && r.age < 45).length,
        data.filter(r => r.age >= 45 && r.age < 55).length,
        data.filter(r => r.age >= 55).length
    ];

    createChart("ageChart", "bar", ageLabels, ageValues, colors[0]);


    // Grafik pendapatan
    const incomeLabels = [
        "0-20", "20-40", "40-60", "60-80", "80-100", "100+"
    ];

    const incomeRanges = [
        [0, 20], [20, 40], [40, 60],
        [60, 80], [80, 100], [100, Infinity]
    ];

    const incomeValues = incomeRanges.map(([a, b]) =>
        data.filter(r => r.income >= a && r.income < b).length
    );

    createChart(
        "incomeChart", "bar", incomeLabels, incomeValues, colors[1]
    );


    // Grafik spending score
    const spendingLabels = [
        "0-20", "20-40", "40-60", "60-80", "80-100"
    ];

    const spendingRanges = [
        [0, 20], [20, 40], [40, 60], [60, 80], [80, 101]
    ];

    const spendingValues = spendingRanges.map(([a, b]) =>
        data.filter(r => r.spending >= a && r.spending < b).length
    );

    createChart(
        "spendingChart", "bar",
        spendingLabels, spendingValues, colors[2]
    );


    // Grafik gender
    const female = data.filter(r => r.gender === "Female").length;
    const male = data.length - female;

    createChart(
        "genderChart", "doughnut",
        ["Female", "Male"], [female, male],
        [colors[3], colors[0]]
    );


    // Grafik clustering
    if (charts.clusterChart) {
        charts.clusterChart.destroy();
    }

    charts.clusterChart = new Chart($("clusterChart"), {
        type: "scatter",
        data: {
            datasets: Array.from({ length: k }, (_, i) => ({
                label: "Cluster " + i,
                data: data
                    .filter(r => r.cluster === i)
                    .map(r => ({
                        x: r.income,
                        y: r.spending
                    })),
                backgroundColor: colors[i % colors.length]
            }))
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Annual Income (k$)"
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: "Spending Score"
                    },
                    min: 0,
                    max: 100
                }
            }
        }
    });


    // Jumlah pelanggan per cluster
    let clusterCounts = Array.from(
        { length: k },
        (_, i) => data.filter(r => r.cluster === i).length
    );

    createChart(
        "countChart",
        "bar",
        Array.from({ length: k }, (_, i) => "Cluster " + i),
        clusterCounts,
        colors
    );


    // Visualisasi proyeksi dua dimensi ilustratif
    if (charts.pcaChart) {
        charts.pcaChart.destroy();
    }

    const normalized = standardize(data);

    charts.pcaChart = new Chart($("pcaChart"), {
        type: "scatter",
        data: {
            datasets: Array.from({ length: k }, (_, i) => ({
                label: "Cluster " + i,
                data: data
                    .map((row, j) => ({ row, j }))
                    .filter(item => item.row.cluster === i)
                    .map(item => ({
                        x: normalized.points[item.j][1]
                            - 0.3 * normalized.points[item.j][0],
                        y: normalized.points[item.j][2]
                            + 0.2 * normalized.points[item.j][0]
                    })),
                backgroundColor: colors[i % colors.length]
            }))
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}


/* TABEL DATASET */
function updateTable() {
    $("datasetTable").innerHTML = data.slice(0, 12).map(row => `
        <tr>
            <td>${row.id}</td>
            <td>${row.gender}</td>
            <td>${row.age}</td>
            <td>${row.income.toFixed(1)}</td>
            <td>${row.spending}</td>
            <td>${row.cluster}</td>
        </tr>
    `).join("");
}


/* TABEL CLUSTER */
function updateClusterTable() {
    $("clusterTable").innerHTML = Array.from(
        { length: k },
        (_, i) => {
            const rows = data.filter(r => r.cluster === i);

            const average = key => rows.length
                ? rows.reduce((sum, r) => sum + r[key], 0) / rows.length
                : 0;

            return `
                <tr>
                    <td>Cluster ${i}</td>
                    <td>${rows.length}</td>
                    <td>${average("age").toFixed(1)}</td>
                    <td>${average("income").toFixed(1)}</td>
                    <td>${average("spending").toFixed(1)}</td>
                </tr>
            `;
        }
    ).join("");
}


/* UPDATE DASHBOARD */
function updateDashboard() {
    $("total").textContent = data.length;
    $("clusters").textContent = k;

    $("income").textContent = (
        data.reduce((sum, r) => sum + r.income, 0) / data.length
    ).toFixed(1) + "k";

    $("spend").textContent = (
        data.reduce((sum, r) => sum + r.spending, 0) / data.length
    ).toFixed(1);

    $("valid").textContent = data.length;

    updateTable();
    updateClusterTable();
    updateCharts();
}


/* PREDIKSI SATU PELANGGAN */
function predictCluster(values) {
    const point = values.map((value, j) =>
        (value - model.mean[j]) / model.std[j]
    );

    let best = 0;
    let minDistance = Infinity;

    model.centers.forEach((center, i) => {
        const dist = distance(point, center);

        if (dist < minDistance) {
            minDistance = dist;
            best = i;
        }
    });

    return best;
}

$("predict").addEventListener("submit", function(e) {
    e.preventDefault();

    const age = Number($("pa").value);
    const income = Number($("pi").value);
    const spending = Number($("ps").value);

    if (
        age < 15 || age > 100 ||
        income < 0 ||
        spending < 1 || spending > 100
    ) {
        alert("Masukkan data pelanggan yang valid.");
        return;
    }

    const cluster = predictCluster([
        age, income, spending
    ]);

    $("result").innerHTML = `
        <h2>Hasil Prediksi</h2>
        <h1>Cluster ${cluster}</h1>
        <p>
            Pelanggan berhasil dikelompokkan berdasarkan
            usia, pendapatan tahunan, dan spending score.
        </p>
    `;
});


/* UPLOAD CSV */
$("csv").addEventListener("change", function(e) {
    const file = e.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function() {
        try {
            const lines = reader.result.trim().split(/\r?\n/);

            const headers = lines.shift()
                .toLowerCase()
                .replaceAll('"', '')
                .split(',')
                .map(x => x.trim().replaceAll('_', ' '));

            const ageIndex = headers.indexOf("age");

            const incomeIndex = headers.findIndex(x =>
                ["annual income (k$)", "annual income", "income"].includes(x)
            );

            const spendingIndex = headers.findIndex(x =>
                ["spending score (1-100)", "spending score", "spendingscore"].includes(x)
            );

            const idIndex = headers.findIndex(x =>
                ["customerid", "customer id"].includes(x)
            );

            if (
                ageIndex < 0 ||
                incomeIndex < 0 ||
                spendingIndex < 0
            ) {
                throw new Error(
                    "Kolom Age, Annual Income, dan Spending Score wajib tersedia."
                );
            }

            bulk = lines.filter(Boolean).map((line, index) => {
                const values = line.split(',').map(x =>
                    x.trim().replaceAll('"', '')
                );

                return {
                    id: idIndex < 0 ? index + 1 : values[idIndex],
                    age: Number(values[ageIndex]),
                    income: Number(values[incomeIndex]),
                    spending: Number(values[spendingIndex])
                };
            }).filter(r =>
                Number.isFinite(r.age) &&
                Number.isFinite(r.income) &&
                Number.isFinite(r.spending)
            );

            if (bulk.length === 0) {
                throw new Error("Tidak ada data valid dalam CSV.");
            }

            $("massTable").innerHTML = bulk.map(row => {
                const cluster = predictCluster([
                    row.age, row.income, row.spending
                ]);

                row.cluster = cluster;

                return `
                    <tr>
                        <td>${row.id}</td>
                        <td>${row.age}</td>
                        <td>${row.income}</td>
                        <td>${row.spending}</td>
                        <td>Cluster ${cluster}</td>
                    </tr>
                `;
            }).join("");

            $("status").textContent =
                bulk.length + " data pelanggan berhasil dibaca.";

        } catch (error) {
            $("status").textContent = error.message;
        }
    };

    reader.readAsText(file);
});


/* DOWNLOAD HASIL CSV */
$("download").addEventListener("click", function() {
    if (bulk.length === 0) {
        alert("Silakan upload CSV terlebih dahulu.");
        return;
    }

    const header =
        "CustomerID,Age,Annual Income (k$),Spending Score,Cluster";

    const rows = bulk.map(r =>
        [r.id, r.age, r.income, r.spending, r.cluster].join(",")
    );

    const csv = [header, ...rows].join("\n");

    const blob = new Blob([csv], {
        type: "text/csv"
    });

    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "hasil_segmentasi.csv";
    link.click();

    URL.revokeObjectURL(link.href);
});


/* JALANKAN MODEL */
trainModel();
