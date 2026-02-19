const canvas = document.getElementById("boids");
const ctx = canvas.getContext("2d");

const countRange = document.getElementById("countRange");
const speedRange = document.getElementById("speedRange");
const countValue = document.getElementById("countValue");
const speedValue = document.getElementById("speedValue");

const CONFIG = {
    perceptionRadius: 64,
    separationRadius: 22,
    baseMaxSpeed: 2.2,
    maxForce: 0.048,
    separationWeight: 1.4,
    alignmentWeight: 1.0,
    cohesionWeight: 0.86,
    boidSize: 3.2
};

let boids = [];
let width = 0;
let height = 0;
let speedMultiplier = Number(speedRange.value);

function randomBetween(min, max) {
    return min + Math.random() * (max - min);
}

function limitVector(vector, max) {
    const magnitude = Math.hypot(vector.x, vector.y);
    if (magnitude > max && magnitude > 0) {
        vector.x = (vector.x / magnitude) * max;
        vector.y = (vector.y / magnitude) * max;
    }
}

class Boid {
    constructor(x = Math.random() * width, y = Math.random() * height) {
        this.position = { x, y };
        const angle = Math.random() * Math.PI * 2;
        const speed = randomBetween(0.8, 1.6);
        this.velocity = {
            x: Math.cos(angle) * speed,
            y: Math.sin(angle) * speed
        };
        this.acceleration = { x: 0, y: 0 };
    }

    applyForce(force) {
        this.acceleration.x += force.x;
        this.acceleration.y += force.y;
    }

    steerTowards(target, maxSpeed) {
        const steer = {
            x: target.x - this.velocity.x,
            y: target.y - this.velocity.y
        };
        limitVector(steer, CONFIG.maxForce);
        return steer;
    }

    flock(others, maxSpeed) {
        const separation = { x: 0, y: 0 };
        const alignment = { x: 0, y: 0 };
        const cohesion = { x: 0, y: 0 };

        let separationCount = 0;
        let neighborCount = 0;

        for (const other of others) {
            if (other === this) {
                continue;
            }

            const dx = other.position.x - this.position.x;
            const dy = other.position.y - this.position.y;
            const distance = Math.hypot(dx, dy);

            if (distance < CONFIG.separationRadius && distance > 0) {
                separation.x -= dx / distance;
                separation.y -= dy / distance;
                separationCount += 1;
            }

            if (distance < CONFIG.perceptionRadius) {
                alignment.x += other.velocity.x;
                alignment.y += other.velocity.y;
                cohesion.x += other.position.x;
                cohesion.y += other.position.y;
                neighborCount += 1;
            }
        }

        if (separationCount > 0) {
            separation.x /= separationCount;
            separation.y /= separationCount;
            const separationMag = Math.hypot(separation.x, separation.y);
            if (separationMag > 0) {
                separation.x = (separation.x / separationMag) * maxSpeed;
                separation.y = (separation.y / separationMag) * maxSpeed;
            }
            const steer = this.steerTowards(separation, maxSpeed);
            this.applyForce({
                x: steer.x * CONFIG.separationWeight,
                y: steer.y * CONFIG.separationWeight
            });
        }

        if (neighborCount > 0) {
            alignment.x /= neighborCount;
            alignment.y /= neighborCount;
            const alignmentMag = Math.hypot(alignment.x, alignment.y);
            if (alignmentMag > 0) {
                alignment.x = (alignment.x / alignmentMag) * maxSpeed;
                alignment.y = (alignment.y / alignmentMag) * maxSpeed;
            }

            cohesion.x = cohesion.x / neighborCount - this.position.x;
            cohesion.y = cohesion.y / neighborCount - this.position.y;
            const cohesionMag = Math.hypot(cohesion.x, cohesion.y);
            if (cohesionMag > 0) {
                cohesion.x = (cohesion.x / cohesionMag) * maxSpeed;
                cohesion.y = (cohesion.y / cohesionMag) * maxSpeed;
            }

            const alignSteer = this.steerTowards(alignment, maxSpeed);
            const cohesionSteer = this.steerTowards(cohesion, maxSpeed);

            this.applyForce({
                x: alignSteer.x * CONFIG.alignmentWeight,
                y: alignSteer.y * CONFIG.alignmentWeight
            });
            this.applyForce({
                x: cohesionSteer.x * CONFIG.cohesionWeight,
                y: cohesionSteer.y * CONFIG.cohesionWeight
            });
        }
    }

    update(maxSpeed) {
        this.velocity.x += this.acceleration.x;
        this.velocity.y += this.acceleration.y;
        limitVector(this.velocity, maxSpeed);

        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        this.acceleration.x = 0;
        this.acceleration.y = 0;
    }

    wrap() {
        if (this.position.x < 0) {
            this.position.x = width;
        } else if (this.position.x > width) {
            this.position.x = 0;
        }

        if (this.position.y < 0) {
            this.position.y = height;
        } else if (this.position.y > height) {
            this.position.y = 0;
        }
    }

    draw() {
        const angle = Math.atan2(this.velocity.y, this.velocity.x);
        const size = CONFIG.boidSize;

        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(size * 1.6, 0);
        ctx.lineTo(-size, size * 0.7);
        ctx.lineTo(-size, -size * 0.7);
        ctx.closePath();
        ctx.fillStyle = "#f2f2f2";
        ctx.fill();
        ctx.restore();
    }
}

function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}

function setBoidCount(targetCount) {
    while (boids.length < targetCount) {
        boids.push(new Boid());
    }
    while (boids.length > targetCount) {
        boids.pop();
    }
}

function updateLabels() {
    countValue.textContent = String(boids.length);
    speedValue.textContent = speedMultiplier.toFixed(2);
}

function animate() {
    ctx.clearRect(0, 0, width, height);
    const maxSpeed = CONFIG.baseMaxSpeed * speedMultiplier;

    for (const boid of boids) {
        boid.flock(boids, maxSpeed);
    }

    for (const boid of boids) {
        boid.update(maxSpeed);
        boid.wrap();
        boid.draw();
    }

    requestAnimationFrame(animate);
}

countRange.addEventListener("input", (event) => {
    const target = Number(event.target.value);
    setBoidCount(target);
    updateLabels();
});

speedRange.addEventListener("input", (event) => {
    speedMultiplier = Number(event.target.value);
    updateLabels();
});

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
setBoidCount(Number(countRange.value));
updateLabels();
animate();
