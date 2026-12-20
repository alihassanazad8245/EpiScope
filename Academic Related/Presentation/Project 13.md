# Project 13 · Estimating the spread of an infection in a closed population

**Bahria University, Karachi Campus**  
Department of Software Engineering  
Numerical Analysis Lab · GSL 321  
BSE[4]-7 (B) Morning  
Instructor · FIZZAH MUKHTAR MIRZA

| Enrollment number | Group member |
| --- | --- |
| 02-131232-027 | Ali Hassan Azad |
| 02-131232-130 | Muhammad Bilal Khalid |
| 02-131232-004 | Muhammad Taha |

## Project selection sheet summary

EpiScope estimates how susceptible, infected and recovered groups change within a fixed population. We implement Forward Euler and classical fourth-order Runge–Kutta in Python to solve the same coupled differential equations. We compare peak sizes, peak timing and root mean square errors at shared times as the step decreases. Bisection locates the change from growth to decline using a local linear approximation. Finite differences quantify growth and trapezoidal integration checks the number of new infections against the drop in S. Population conservation and the continuous SIR peak formula provide independent checks on the numerical results.

## Demonstration order

Use [the Roman Urdu demonstration](../Demonstration/DEMO.md) and [viva questions](../Demonstration/VIVA.md) for the speaking notes. The project uses live screens supported by these images.

1. [Starting counts and curves](Simulator-light.png) and [percentages in dark mode](Simulator-dark.png)
2. [The highlighted maximum in the table](Simulation-table.png) and [the lower-transmission experiment](Reduced-transmission.png)
3. [Euler and RK4](Euler-and-RK4.png), [the step-size experiment](Step-size-error.png) and [growth, incidence and the threshold](Peak-and-incidence.png)
4. [Invalid population](Invalid-input.png), [downloads and CSV input](Data-and-reports.png) and [the synthetic sample](Synthetic-observations.png)
5. [Example two-page simulation PDF](EpiScope-example.pdf)

## Submission files

- [Final report and full code appendix](../Documents/EpiScope%20-%20Final%20Semester%20Project%20Report.docx)
- [Original proposal](../Documents/EpiScope-NA%20Project-Proposal.docx)
- [Verification record](../Documents/Verification.md)
- [CSV used for the demonstration](../../data/sample_sir_observations.csv)

For the live review, Ali Hassan Azad leads the SIR equations, solvers and interface. Muhammad Bilal Khalid explains numerical checks and method comparison. Muhammad Taha covers the CSV, PDF and test evidence. The team reviews the complete workflow together.

This sheet contains enrollment details. Keep it with the academic submission.
