import {
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Chart as ChartJS } from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);

const NAVY = "#142B4A";
const TEAL = "#16B8A6";
const MUTED = "#5C6B7A";
const GRID = "rgba(20,43,74,0.08)";

const tooltip = {
  backgroundColor: NAVY,
  padding: 10,
  cornerRadius: 8,
  titleFont: { family: "Inter", size: 12, weight: "600" },
  bodyFont: { family: "Inter", size: 12 },
  displayColors: false,
};

const baseScales = {
  x: {
    grid: { display: false },
    border: { display: false },
    ticks: { color: MUTED, font: { family: "Inter", size: 11 } },
  },
  y: {
    grid: { color: GRID },
    border: { display: false },
    ticks: { color: MUTED, font: { family: "Inter", size: 11 }, precision: 0 },
    beginAtZero: true,
  },
};

export function TrendChart({ labels, series, height = 240 }) {
  const data = {
    labels,
    datasets: series.map((s, i) => ({
      label: s.label,
      data: s.values,
      borderColor: i === 0 ? TEAL : NAVY,
      backgroundColor: i === 0 ? "rgba(22,184,166,0.14)" : "rgba(20,43,74,0.06)",
      fill: true,
      tension: 0.38,
      borderWidth: 2.2,
      pointRadius: 0,
      pointHoverRadius: 4,
      pointBackgroundColor: i === 0 ? TEAL : NAVY,
    })),
  };

  return (
    <div style={{ height }} className="chart-canvas">
      <Line
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: series.length > 1 ? {
              display: true,
              position: "top",
              align: "end",
              labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, color: MUTED, font: { family: "Inter", size: 11 } },
            } : { display: false },
            tooltip,
          },
          scales: baseScales,
          interaction: { mode: "index", intersect: false },
        }}
      />
    </div>
  );
}

export function BarsChart({ labels, values, label = "Listings", height = 240, horizontal = false }) {
  return (
    <div style={{ height }} className="chart-canvas">
      <Bar
        data={{
          labels,
          datasets: [{
            label,
            data: values,
            backgroundColor: horizontal ? "rgba(22,184,166,0.85)" : "rgba(22,184,166,0.85)",
            hoverBackgroundColor: TEAL,
            borderRadius: 6,
            maxBarThickness: 26,
          }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: horizontal ? "y" : "x",
          plugins: { legend: { display: false }, tooltip },
          scales: horizontal
            ? {
                x: { grid: { color: GRID }, border: { display: false }, ticks: { color: MUTED, font: { family: "Inter", size: 11 }, precision: 0 }, beginAtZero: true },
                y: { grid: { display: false }, border: { display: false }, ticks: { color: MUTED, font: { family: "Inter", size: 11 } } },
              }
            : baseScales,
        }}
      />
    </div>
  );
}

export function DonutChart({ labels, values, height = 240 }) {
  return (
    <div style={{ height }} className="chart-canvas">
      <Doughnut
        data={{
          labels,
          datasets: [{
            data: values,
            backgroundColor: ["#16B8A6", "#142B4A", "#7FD8CD", "#E2B15C", "#8A9BB0", "#C9D3DC"],
            borderWidth: 3,
            borderColor: "#FFFFFF",
            hoverOffset: 4,
          }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: "68%",
          plugins: {
            legend: {
              position: "right",
              labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, color: MUTED, font: { family: "Inter", size: 11 }, padding: 12 },
            },
            tooltip,
          },
        }}
      />
    </div>
  );
}
