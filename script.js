// =====================
// URL GOOGLE SHEETS
// =====================
const sheetsUrl = "https://script.google.com/macros/s/AKfycbyYQ8qFVXoGm1YIXtsCkyJ-03u4Q7r3C8aEi_xc42Q8jioRkPHScxIBbPON4G_Lem6l/exec";

// =====================
// GRAFIK KETINGGIAN AIR
// =====================
const ctxGrafik = document.getElementById("grafikAir");
const grafikAir = new Chart(ctxGrafik, {
    type: "line",
    data: {
        labels: [],
        datasets: [{
            label: "Tinggi Air (cm)",
            data: [],
            borderColor: "#1a73e8",
            backgroundColor: "rgba(26,115,232,0.1)",
            borderWidth: 2,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: "#1a73e8",
            pointRadius: 4
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            y: {
                beginAtZero: true,
                title: { display: true, text: "Tinggi (cm)" }
            }
        }
    }
});

// =====================
// PIE CHART
// =====================
const ctxPie = document.getElementById("pieChart");
const pieChart = new Chart(ctxPie, {
    type: "doughnut",
    data: {
        labels: ["Normal", "Waspada", "Bahaya"],
        datasets: [{
            data: [0, 0, 0],
            backgroundColor: ["#28a745", "#ffc107", "#dc3545"],
            borderWidth: 2
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false }
        }
    }
});

// =====================
// CLOCK
// =====================
function updateClock() {
    const now = new Date();
    document.getElementById("tanggal").innerText =
        now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    document.getElementById("jam").innerText =
        now.toLocaleTimeString("id-ID");
}
setInterval(updateClock, 1000);
updateClock();

// =====================
// SIMPAN DATA
// =====================
let allData = [];

// =====================
// FETCH DATA
// =====================
function fetchData() {
    fetch(sheetsUrl)
        .then(res => res.json())
        .then(data => {
            if (!data || data.length === 0) return;
            allData = data;
            prosesData(data);
        })
        .catch(err => console.log("Gagal fetch:", err));
}

// =====================
// PROSES DATA
// =====================
function prosesData(data) {
    const latest  = data[data.length - 1];
    const tinggi  = parseFloat(latest.tinggi);
    const suhu    = parseFloat(latest.suhu);
    const humid   = parseFloat(latest.humidity);
    const status  = latest.status;
    const waktuNow = latest.waktu.split(" ")[1] || "--:--:--";

    // UPDATE CARDS
    document.getElementById("suhu").innerText     = suhu + " °C";
    document.getElementById("humidity").innerText  = humid + " %";
    document.getElementById("tinggiAir").innerText = tinggi + " cm";

    // Status suhu
    const statusSuhu = suhu >= 35 ? "Panas" : suhu >= 30 ? "Hangat" : "Normal";
    document.getElementById("statusSuhu").innerText = statusSuhu;

    // Status humidity
    const statusHumid = humid >= 80 ? "Tinggi" : humid >= 60 ? "Normal" : "Rendah";
    document.getElementById("statusHumidity").innerText = statusHumid;

    // Status tinggi air
    let badgeTinggi = "NORMAL";
    let badgeColor  = "badge-green";
    if (tinggi > 40) {
        badgeTinggi = "BAHAYA";
        badgeColor  = "badge-red";
    } else if (tinggi > 20) {
        badgeTinggi = "WASPADA";
        badgeColor  = "badge-yellow";
    }
    const badgeEl = document.getElementById("statusTinggi");
    badgeEl.innerText  = badgeTinggi;
    badgeEl.className  = "badge " + badgeColor;

    // Status banjir
    let statusBanjir = "AMAN";
    let subStatus    = "Kondisi Normal";
    if (tinggi > 40) {
        statusBanjir = "BAHAYA";
        subStatus    = "Risiko Banjir";
    } else if (tinggi > 20) {
        statusBanjir = "WASPADA";
        subStatus    = "Potensi Genangan";
    }
    document.getElementById("statusBanjir").innerText    = statusBanjir;
    document.getElementById("subStatusBanjir").innerText = subStatus;

    // Warna status banjir
    const banjirEl = document.getElementById("statusBanjir");
    if (statusBanjir == "BAHAYA")       banjirEl.style.color = "#dc3545";
    else if (statusBanjir == "WASPADA") banjirEl.style.color = "#f09800";
    else                                banjirEl.style.color = "#28a745";

    // Update waktu
    document.getElementById("updateSuhu").innerText     = waktuNow;
    document.getElementById("updateHumidity").innerText  = waktuNow;
    document.getElementById("updateTinggi").innerText    = waktuNow;
    document.getElementById("updateBanjir").innerText    = waktuNow;

    // UPDATE GRAFIK
    filterGrafik();

    // UPDATE PIE CHART
    let normal = 0, waspada = 0, bahaya = 0;
    data.forEach(row => {
        const t = parseFloat(row.tinggi);
        if (t > 40)       bahaya++;
        else if (t > 20)  waspada++;
        else              normal++;
    });
    const total = normal + waspada + bahaya;
    pieChart.data.datasets[0].data = [normal, waspada, bahaya];
    pieChart.update();

    document.getElementById("pctNormal").innerText  = total ? Math.round(normal/total*100)  + "%" : "0%";
    document.getElementById("pctWaspada").innerText = total ? Math.round(waspada/total*100) + "%" : "0%";
    document.getElementById("pctBahaya").innerText  = total ? Math.round(bahaya/total*100)  + "%" : "0%";

    // UPDATE TABEL
    const tbody = document.getElementById("tabelRiwayat");
    tbody.innerHTML = "";
    data.slice().reverse().forEach(row => {
        let badgeStatus = "badge-green";
        const t = parseFloat(row.tinggi);
        if (t > 40)      badgeStatus = "badge-red";
        else if (t > 20) badgeStatus = "badge-yellow";

        const tr = `
            <tr>
                <td>${row.waktu}</td>
                <td>${row.suhu}</td>
                <td>${row.humidity}</td>
                <td>${row.tinggi}</td>
                <td><span class="badge ${badgeStatus}">${row.status}</span></td>
            </tr>
        `;
        tbody.insertAdjacentHTML("beforeend", tr);
    });
}

// =====================
// FILTER GRAFIK
// =====================
function filterGrafik() {
    if (allData.length === 0) return;

    const jamFilter = parseInt(document.getElementById("filterJam").value);
    const now       = new Date();
    const batas     = new Date(now.getTime() - jamFilter * 60 * 60 * 1000);

    const filtered = allData.filter(row => {
        const parts = row.waktu.split(" ");
        const [d, m, y] = parts[0].split("/");
        const [hh, mm, ss] = parts[1].split(":");
        const rowDate = new Date(y, m-1, d, hh, mm, ss);
        return rowDate >= batas;
    });

    grafikAir.data.labels = filtered.map(r => r.waktu.split(" ")[1]);
    grafikAir.data.datasets[0].data = filtered.map(r => parseFloat(r.tinggi));
    grafikAir.update();
}

// Fetch setiap 10 detik
setInterval(fetchData, 10000);
fetchData();