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
  localStorage.removeItem("my_hospital_token");
  localStorage.removeItem("my_hospital_role");
  localStorage.removeItem("my_hospital_name");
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
      .then(async function (res) {
        if (res.ok) {
          const data = await res.json();

          localStorage.setItem("my_hospital_token", data.token);
          localStorage.setItem("my_hospital_role", data.role);
          localStorage.setItem("my_hospital_name", data.name);

          alert("เข้าสู่ระบบสำเร็จ!");
          return data;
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

        fetchQueueWithToken();
      })
      .catch(function (err) {
        loginError.style.display = "block";
      });
  }
});

function createPatientRow(patientData) {
  const li = document.createElement("li");
  li.className = "queue-item";
  li.innerText = patientData.name + " - สถานะ " + patientData.status + " ";

  const deleteBtn = document.createElement("button");
  deleteBtn.innerText = "ยกเลิกคิว";
  deleteBtn.className = "btn-delete";
  deleteBtn.addEventListener("click", function () {
    const savedToken = localStorage.getItem('my_hospital_token');

    fetch("/api/patients/" + patientData.id, {
      method: "DELETE",
      headers: {
        Authorization: "Bearer " + savedToken,
      },
    })
      .then(function (res) {
        if (res.ok) {
          return res.json();
        } else {
          throw new Error("ลบไม่สำเร็จ");
        }
      })
      .then(function () {
        li.remove();
        if (queueList.children.length === 0) {
          queueList.innerHTML =
            "<li style='justify-content: center; color: #7f8c8d;'>ไม่มีคิวรอตรวจในขณะนี้</li>";
        }
      })
      .catch(function (err) {
        alert("เกิดข้อผิดพลาด: " + err.message);
      });
  });

  const updateBtn = document.createElement("button");
  updateBtn.innerText = "เรียกคิว";
  updateBtn.className = "btn-call";
  updateBtn.addEventListener("click", function () {
    const savedToken = localStorage.getItem('my_hospital_token');

    fetch("/api/patients/" + patientData.id, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + savedToken,
      },
      body: JSON.stringify({ status: "กำลังตรวจ" }),
    })
      .then(function (res) {
        return res.json();
      })
      .then(function () {
        fetchQueueWithToken();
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

    const savedToken = localStorage.getItem("my_hospital_token");

    fetch("/api/patients", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + savedToken,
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

function fetchQueueWithToken() {
  const savedToken = localStorage.getItem("my_hospital_token");

  fetch("/api/patients", {
    headers: {
      Authorization: "Bearer " + savedToken,
    },
  })
    .then((res) => res.json())
    .then((patients) => {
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
}

function checkAutoLogin() {
  const savedToken = localStorage.getItem("my_hospital_token");
  const savedRole = localStorage.getItem("my_hospital_role");
  const savedName = localStorage.getItem("my_hospital_name");

  if (savedToken && savedRole && savedName) {
    loginSection.style.display = "none";
    queueSection.style.display = "block";

    currentRole = savedRole;
    welcomeName.innerText = savedName;
    userRole.innerText = currentRole;

    if (currentRole === "doctor") {
      patientNameInput.style.display = "none";
      addBtn.style.display = "none";
    } else {
      patientNameInput.style.display = "block";
      addBtn.style.display = "block";
    }

    fetchQueueWithToken();
  }
}

checkAutoLogin();
