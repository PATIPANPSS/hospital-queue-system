const queueList = document.getElementById("queueList");
const addBtn = document.getElementById("addBtn");
const patientNameInput = document.getElementById("patientName");

const loginSection = document.getElementById("loginSection");
const queueSection = document.getElementById("queueSection");
const loginError = document.getElementById("loginError");

const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const loginBtn = document.getElementById("loginBtn");

const welcomeName = document.getElementById("welcomeName");
const userRole = document.getElementById("userRole");

const logoutBtn = document.getElementById("logoutBtn");

let currentRole = "";

logoutBtn.addEventListener("click", function () {
  window.location.reload();
});

loginBtn.addEventListener("click", function () {
  const userVal = usernameInput.value;
  const passVal = passwordInput.value;

  if (userVal !== "" && passVal !== "") {
    const loginData = { username: userVal, password: passVal };

    fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(loginData),
    })
      .then(function (res) {
        if (res.ok) {
          return res.json();
        } else {
          throw new Error("ล็อกอินไม่ผ่าน");
        }
      })
      .then(function (userData) {
        loginError.style.display = "none";

        loginSection.style.display = "none";
        queueSection.style.display = "block";

        welcomeName.innerText = userData.name;
        userRole.innerText = userData.role;

        currentRole = userData.role;

        if (currentRole === "doctor") {
          patientNameInput.style.display = "none";
          addBtn.style.display = "none";
        } else {
          patientNameInput.style.display = "block";
          addBtn.style.display = "block";
        }

        fetch("/api/patients")
          .then(function (res) {
            return res.json();
          })
          .then(function (patients) {
            queueList.innerHTML = "";

            if (patients.length === 0) {
              queueList.innerHTML =
                "<li style='justify-content: center; color: #7f8c8d;'>ไม่มีคิวรอตรวจในขณะนี้</li>";
            } else {
              patients.forEach(function (patient) {
                const li = createPatientRow(patient);
                queueList.appendChild(li);
              });
            }
          });
      })
      .catch(function (err) {
        loginError.style.display = "block";
      });
  }
});

function createPatientRow(patientData) {
  const li = document.createElement("li");
  li.innerText = patientData.name + " - สถานะ " + patientData.status + " ";

  const deleteBtn = document.createElement("button");
  deleteBtn.innerText = "ยกเลิกคิว";
  deleteBtn.addEventListener("click", function () {
    fetch("/api/patients/" + patientData.id, {
      method: "DELETE",
    })
      .then(function (res) {
        return res.json();
      })
      .then(function () {
        li.remove();

        if (queueList.children.length === 0) {
          queueList.innerHTML =
            "<li style='justify-content: center; color: #7f8c8d;'>ไม่มีคิวรอตรวจในขณะนี้</li>";
        }
      });
  });

  const updateBtn = document.createElement("button");
  updateBtn.innerText = "เรียกคิว";
  updateBtn.addEventListener("click", function () {
    fetch("/api/patients/" + patientData.id, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "กำลังตรวจ" }),
    })
      .then(function (res) {
        return res.json();
      })
      .then(function () {
        queueList.innerHTML = "";

        fetch("/api/patients")
          .then(function (res) {
            return res.json();
          })
          .then(function (patients) {
            queueList.innerHTML = "";

            if (patients.length === 0) {
              queueList.innerHTML =
                "<li style='justify-content: center; color: #7f8c8d;'>ไม่มีคิวรอตรวจในขณะนี้</li>";
            } else {
              patients.forEach(function (patient) {
                const li = createPatientRow(patient);
                queueList.appendChild(li);
              });
            }
          });
      });
  });

  if (currentRole === "nurse") {
    li.appendChild(deleteBtn);
  }

  if (currentRole === "doctor") {
    li.appendChild(updateBtn);
  }

  return li;
}

addBtn.addEventListener("click", function () {
  const nameValue = patientNameInput.value;

  if (nameValue !== "") {
    const dataToSend = { name: nameValue };

    fetch("/api/patients", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dataToSend),
    })
      .then(function (res) {
        return res.json();
      })
      .then(function (newPatient) {
        const li = createPatientRow(newPatient);
        queueList.appendChild(li);
        patientNameInput.value = "";
      });
  }
});
