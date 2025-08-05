import { Component, OnInit } from '@angular/core';
import { EmployeeService } from '../../services/employee';
import { CommonModule } from '@angular/common';
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartType } from 'chart.js';

import ChartDataLabels from 'chartjs-plugin-datalabels';
import { Chart, registerables } from 'chart.js';
import { Employee } from '../../models/employee';

Chart.register(...registerables, ChartDataLabels);

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [CommonModule, NgChartsModule],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
})
export class EmployeeListComponent implements OnInit {
  employees: any[] = [];
  timeEntries: Employee[] = [];
  employeesWithHours: { name: string; totalHours: string }[] = [];

  chartLabels: string[] = [];
  chartData: ChartConfiguration<'pie'>['data']['datasets'] = [
    {
      data: [],
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'],
    },
  ];
  chartType: 'pie' = 'pie';

  chartOptions: ChartConfiguration<'pie'>['options'] = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#333',
          font: { size: 14 },
        },
      },
      datalabels: {
        color: '#fff',
        formatter: (value: number, context) => {
          const dataArr = context.chart.data.datasets[0].data as number[];
          const total = dataArr.reduce((acc, val) => acc + val, 0);
          const percentage = ((value / total) * 100).toFixed(1) + '%';
          return percentage;
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const value = context.raw as number;
            return `${label}: ${value} hrs`;
          },
        },
      },
    },
  };

  constructor(private employeeService: EmployeeService) {}

  calculateEmployeeHours(entries: Employee[]): any[] {
    const employeeMap: { [key: string]: number } = {};

    entries.forEach((entry) => {
      if (entry.EmployeeName) {
        const start = new Date(entry.StarTimeUtc).getTime();
        const end = new Date(entry.EndTimeUtc).getTime();

        const hours = (end - start) / (1000 * 60 * 60);

        if (!employeeMap[entry.EmployeeName]) {
          employeeMap[entry.EmployeeName] = 0;
        }

        employeeMap[entry.EmployeeName] += hours;
      }
    });

    return Object.keys(employeeMap).map((name) => ({
      name: name,
      totalHours: employeeMap[name].toFixed(2),
    }));
  }
  ngOnInit(): void {
    this.employeeService.getTimeEntries().subscribe({
      next: (data: Employee[]) => {
        this.timeEntries = data;
        console.log('Total Entries:', this.timeEntries.length);

        this.employeesWithHours = this.calculateEmployeeHours(
          this.timeEntries
        ).sort((a, b) => parseFloat(b.totalHours) - parseFloat(a.totalHours));

        console.log('Employees With Hours:', this.employeesWithHours);

        this.chartLabels = this.employeesWithHours.map((emp) => emp.name);
        this.chartData[0].data = this.employeesWithHours.map((emp) =>
          parseFloat(emp.totalHours)
        );

        this.chartData = [...this.chartData];
      },
      error: (err) => {
        console.error('Error fetching time entries:', err);
      },
    });
  }
}
