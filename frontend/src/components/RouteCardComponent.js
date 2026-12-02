import { formatDuration } from '../tracking/JourneyController.js';

export const RouteCardComponent = {
  render(routes, selectedRouteId, onCardClick) {
    const routeCardsList = document.getElementById("route-cards-list");
    if (!routeCardsList) return;

    routeCardsList.innerHTML = "";
    routes.forEach(route => {
        const isSelected = route.id === selectedRouteId;
        const distKm = (route.distance / 1000).toFixed(1);
        const walkFormatted = formatDuration(route.duration);
        const vehicleSecs = route.vehicleDuration ?? Math.max(60, Math.round(route.distance / (25 / 3.6)));
        const vehicleFormatted = formatDuration(vehicleSecs);
        const isVehicle = route.travelMode === 'vehicle';
        const timeItems = isVehicle
          ? `<span class="mode-primary"><i class="fa-solid fa-car"></i> ${vehicleFormatted}</span>
             <span class="mode-secondary"><i class="fa-solid fa-person-walking"></i> ${walkFormatted}</span>`
          : `<span class="mode-primary"><i class="fa-solid fa-person-walking"></i> ${walkFormatted}</span>
             <span class="mode-secondary"><i class="fa-solid fa-car"></i> ${vehicleFormatted}</span>`;
        
        let scoreClass = "badge-safe";
        if (route.safetyScore < 50) scoreClass = "badge-danger";
        else if (route.safetyScore < 80) scoreClass = "badge-caution";

        const card = document.createElement("div");
        card.className = `route-card ${isSelected ? 'selected' : ''}`;
        card.innerHTML = `
            <div class="route-info">
                <span class="route-title">${route.name}</span>
                <span class="route-meta">
                    ${timeItems}
                    <span><i class="fa-solid fa-arrows-left-right"></i> ${distKm} km</span>
                </span>
            </div>
            <div class="route-score-badge ${scoreClass}">
                ${route.safetyScore}%
            </div>
        `;

        card.addEventListener("click", () => {
            if (onCardClick) {
              onCardClick(route.id);
            }
        });

        routeCardsList.appendChild(card);
    });
  }
};
