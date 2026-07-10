export const exportPDFSchedule = (schedule) => {
  const { dayGoals = [], activities = [] } = schedule;

  // Generate HTML content for PDF
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Schedule Export</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 20px;
            line-height: 1.6;
            color: #333;
          }
          h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 10px; }
          h2 { color: #1e40af; margin-top: 20px; }
          .goals-section { margin-bottom: 20px; }
          .goal-item { margin-left: 20px; padding: 8px; background-color: #f0f9ff; border-left: 3px solid #1e40af; margin-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th { background-color: #1e40af; color: white; padding: 12px; text-align: left; }
          td { padding: 10px; border-bottom: 1px solid #ddd; }
          tr:nth-child(even) { background-color: #f9fafb; }
          .activity-detail { margin-top: 20px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; background-color: #fafafa; }
          .detail-label { font-weight: bold; color: #1e40af; margin-top: 10px; }
          .detail-value { margin-left: 10px; white-space: pre-wrap; }
        </style>
      </head>
      <body>
        <h1>Scout Program Schedule</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>

        ${
          dayGoals.length > 0
            ? `
          <div class="goals-section">
            <h2>Day Goals</h2>
            ${dayGoals.map((goal) => `<div class="goal-item">${goal}</div>`).join("")}
          </div>
        `
            : ""
        }

        ${
          activities.length > 0
            ? `
          <h2>Activities Schedule</h2>
          <table>
            <thead>
              <tr>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Activity</th>
                <th>Responsible</th>
              </tr>
            </thead>
            <tbody>
              ${activities
                .map(
                  (activity) => `
                <tr>
                  <td>${activity.startTime || "-"}</td>
                  <td>${activity.endTime || "-"}</td>
                  <td>${activity.title || "-"}</td>
                  <td>${activity.responsible || "-"}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>

          <h2>Activity Details</h2>
          ${activities
            .map(
              (activity) => `
            <div class="activity-detail">
              <h3>${activity.title || "Untitled Activity"}</h3>
              <div class="detail-label">Time:</div>
              <div class="detail-value">${activity.startTime || "-"} to ${activity.endTime || "-"}</div>
              
              ${
                activity.objectives
                  ? `
                <div class="detail-label">Objectives:</div>
                <div class="detail-value">${activity.objectives}</div>
              `
                  : ""
              }
              
              ${
                activity.location
                  ? `
                <div class="detail-label">Location:</div>
                <div class="detail-value">${activity.location}</div>
              `
                  : ""
              }
              
              ${
                activity.materials
                  ? `
                <div class="detail-label">Materials:</div>
                <div class="detail-value">${activity.materials}</div>
              `
                  : ""
              }
              
              ${
                activity.development
                  ? `
                <div class="detail-label">Development:</div>
                <div class="detail-value">${activity.development}</div>
              `
                  : ""
              }
              
              ${
                activity.closure
                  ? `
                <div class="detail-label">Closure:</div>
                <div class="detail-value">${activity.closure}</div>
              `
                  : ""
              }
              
              ${
                activity.resources
                  ? `
                <div class="detail-label">Resources:</div>
                <div class="detail-value">${activity.resources}</div>
              `
                  : ""
              }
              
              ${
                activity.summary
                  ? `
                <div class="detail-label">Summary:</div>
                <div class="detail-value">${activity.summary}</div>
              `
                  : ""
              }
            </div>
          `,
            )
            .join("")}
        `
            : ""
        }
      </body>
    </html>
  `;

  // Open print dialog
  const printWindow = window.open("", "", "width=800,height=600");
  printWindow.document.write(htmlContent);
  printWindow.document.close();
  printWindow.print();
};
