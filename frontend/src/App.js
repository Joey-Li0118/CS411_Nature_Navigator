//Note: We utilized AI in this app.js file in order to help construct the frontend UI.
import { useState, useEffect } from "react";
import MapView from "./MapView";
const allowedUsers = [9865020, 9865023, 9865022, 9865021];

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false); 
  const [showLogin, setShowLogin] = useState(true);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    username: "",
    password: "",
    email: "",
    phone: "",
  });
  const [showCreateLog, setShowCreateLog] = useState(false);
  const [newLog, setNewLog] = useState({
    CommonName: "",
    Description: "",
    Latitude: "",
    Longitude: "",
    ImageURL: "",
    Year: "",
    Month: "",
    Day: "",
    TimeObserved: "",
    BuildingCode: "",
    DistanceKM: ""
  });
  const [userId, setUserId] = useState(null);
  const [tables, setTables] = useState([]);
  const [selected, setSelected] = useState(null);
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showEditLog, setShowEditLog] = useState(false);
  const [editLog, setEditLog] = useState(null);
  const [showWeatherReport, setShowWeatherReport] = useState(false);
  const [weatherReportData, setWeatherReportData] = useState([]);
  const locations = [
    { lat: 34.052235, lng: -118.243683, title: "Los Angeles" },
    { lat: 40.712776, lng: -74.005974, title: "New York" },
    { lat: 41.878113, lng: -87.629799, title: "Chicago" }
  ];

  // Helper to normalize a row into a {lat,lng,title} object
  const toMapLocation = (item) => {
    if (!item) return null;
    const lat = item.Latitude ?? item.latitude ?? item.lat ?? item.Lat ?? item.LATITUDE;
    const lng = item.Longitude ?? item.longitude ?? item.lng ?? item.Long ?? item.LONGITUDE;
    const title = item.CommonName ?? item.Common_Name ?? item.title ?? item.name ?? "";
    if (lat == null || lng == null) return null;
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) return null;
    return { lat: latNum, lng: lngNum, title };
  };

  // Compute locations to render on the map: prefer searchResults, then NatureLoggings rows, else sample locations
  let mapLocations = locations;
  if (searchResults && searchResults.length > 0) {
    mapLocations = searchResults.map(toMapLocation).filter(Boolean);
  } else if (selected === "NatureLoggings" && rows && rows.length > 0) {
    mapLocations = rows.map(toMapLocation).filter(Boolean);
  }


  const [showProcModal, setShowProcModal] = useState(false);
  const [procInputs, setProcInputs] = useState({
    startDate: "",
    endDate: "",
    buildingCode: ""
  });
  
  const [procResults, setProcResults] = useState({
    monthlyReport: [],
    wildlifeSummary: []
  });

  // login
  const handleLogin = () => {
    fetch("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(loginForm),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Login failed");
        return res.json();
      })
      .then((data) => {
        setIsLoggedIn(true);
        setUserId(data.userId);
        setShowLogin(false);
      })
      .catch((err) => alert(err.message));
  };

  // registration
  const handleRegister = () => {
    fetch("/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(registerForm),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Registration failed");
        return res.json();
      })
      .then(() => alert("Registration successful! Please log in."))
      .catch((err) => alert(err.message));
  };

  // create log entry
  const handleCreateLog = () => {
    fetch("/createlog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        UserId: userId,  
        ...newLog
      })
    })
      .then(res => res.json())
      .then((data) => {
        if (!data.success) {
          alert("Error: " + data.error);
          return;
        }
  
        alert("Log entry created!");
        setShowCreateLog(false);
  
       
        if (selected === "NatureLoggings") {
          fetch(`/table/NatureLoggings`)
            .then(res => res.json())
            .then(setRows);
        }
      })
      .catch(err => alert("Failed to create log: " + err.message));
  };
  

  useEffect(() => {
    if (!isLoggedIn) return;
    fetch("/tables")
      .then((res) => res.json())
      .then(setTables);
  }, [isLoggedIn]);


  useEffect(() => {
    if (!selected) return;
    if (selected === "Users" && !allowedUsers.includes(Number(userId))) {
      setRows([]);
      alert("Access denied.");
      return;
    }
    
    setSearchResults([]);
    setProcResults({ monthlyReport: [], wildlifeSummary: [] }); 
    
    fetch(`/table/${selected}`)
      .then((res) => res.json())
      .then(setRows);
  }, [selected, userId]);

  // Search
  const handleSearch = () => {
    if (!search.trim()) return;
  
    setSelected(null);
    setProcResults({ monthlyReport: [], wildlifeSummary: [] }); 
  
    const query = search.trim();
  

    if (/^\d+$/.test(query)) {
      fetch(`/search_logId?logId=${query}`)
        .then((res) => res.json())
        .then(setSearchResults);
    } else {
      
      fetch(`/search?name=${encodeURIComponent(query)}`)
        .then((res) => res.json())
        .then(setSearchResults);
    }
  };

  const handleDeleteLog = (logId) => {
    if (!userId) return;
  
    if (!window.confirm("Are you sure you want to delete this log?")) return;
  
    fetch(`/deletelog/${logId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId })
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          alert("Log deleted successfully!");
          
          if (selected === "NatureLoggings") {
            fetch(`/table/NatureLoggings`)
              .then((res) => res.json())
              .then(setRows);
          }
        } else {
          alert("Error deleting log: " + data.error);
        }
      })
      .catch((err) => alert("Failed to delete log: " + err.message));
  };
  const handleEditLog = (updated) => {
    fetch(`/editlog/${updated.LogId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        UserId: userId,  
        ...updated
      })
    })
      .then(res => res.json())
      .then((data) => {
        if (!data.success) {
          alert("Error editing log: " + data.error);
          return;
        }
  
        alert("Log updated successfully!");
        setShowEditLog(false);
  
        if (selected === "NatureLoggings") {
          fetch(`/table/NatureLoggings`)
            .then(res => res.json())
            .then(setRows);
        }
  
        
        if (searchResults.length > 0) {
          handleSearch();
        }
      })
      .catch(err => alert("Edit failed: " + err.message));
  };

  const formatDateOnly = (dateString) => {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };
  const handleRunWeatherUpdate = () => {
    if (!window.confirm("This will tag all freezing-weather logs with '[sub-freezing]'. Continue?")) return;

    // Clear other views to focus on this report
    setSelected(null);
    setSearchResults([]);
    setProcResults({ monthlyReport: [], wildlifeSummary: [] });

    fetch("/update-weather-context", {
      method: "POST",
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          alert("Transaction failed: " + data.error);
        } else {
          setWeatherReportData(data.data);
          setShowWeatherReport(true);
          alert("Batch update complete! Viewing Winter Watcher Leaderboard.");
        }
      })
      .catch((err) => alert("Request failed: " + err.message));
  };

  
  const handleRunStoredProc = () => {
    if(!procInputs.startDate || !procInputs.endDate || !procInputs.buildingCode) {
      alert("Please fill in all fields");
      return;
    }

    fetch("/storedprocedure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate: procInputs.startDate,
        endDate: procInputs.endDate,
        buildingCode: procInputs.buildingCode 
      })
    })
    .then(res => res.json())
    .then(data => {
      if(data.error) {
        alert("Error: " + data.error);
      } else if (typeof data !== 'object' || data === null) {
        alert("Received unexpected data format from the server.");
        setProcResults({ monthlyReport: [], wildlifeSummary: [] });
      } else {
        setProcResults(data); 
        setShowProcModal(false);
        setSelected(null);
        setSearchResults([]);
      }
    })
    .catch(err => alert("Request failed: " + err.message));
  };


  if (showLogin) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75">
        <div className="bg-white p-6 rounded shadow-md">
          <h2 className="text-xl font-bold mb-4">Login</h2>
          <input
            type="text"
            placeholder="Username"
            value={loginForm.username}
            onChange={(e) =>
              setLoginForm({ ...loginForm, username: e.target.value })
            }
            className="border px-2 py-1 mb-2 w-full"
          />
          <input
            type="password"
            placeholder="Password"
            value={loginForm.password}
            onChange={(e) =>
              setLoginForm({ ...loginForm, password: e.target.value })
            }
            className="border px-2 py-1 mb-4 w-full"
          />
          <button
            onClick={handleLogin}
            className="px-4 py-2 bg-blue-600 text-white rounded w-full"
          >
            Login
          </button>
          <p className="text-center mt-4">
            Don't have an account?{" "}
            <span
              className="text-blue-600 cursor-pointer"
              onClick={() => setShowLogin(false)}
            >
              Register
            </span>
          </p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75">
        <div className="bg-white p-6 rounded shadow-md">
          <h2 className="text-xl font-bold mb-4">Register</h2>
          <input
            type="text"
            placeholder="Username"
            value={registerForm.username}
            onChange={(e) =>
              setRegisterForm({ ...registerForm, username: e.target.value })
            }
            className="border px-2 py-1 mb-2 w-full"
          />
          <input
            type="password"
            placeholder="Password"
            value={registerForm.password}
            onChange={(e) =>
              setRegisterForm({ ...registerForm, password: e.target.value })
            }
            className="border px-2 py-1 mb-2 w-full"
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={registerForm.email}
            onChange={(e) =>
              setRegisterForm({ ...registerForm, email: e.target.value })
            }
            className="border px-2 py-1 mb-2 w-full"
          />
          <input
            type="text"
            placeholder="Phone (optional)"
            value={registerForm.phone}
            onChange={(e) =>
              setRegisterForm({ ...registerForm, phone: e.target.value })
            }
            className="border px-2 py-1 mb-4 w-full"
          />
          <button
            onClick={handleRegister}
            className="px-4 py-2 bg-green-600 text-white rounded w-full"
          >
            Register
          </button>
          <p className="text-center mt-4">
            Already have an account?{" "}
            <span
              className="text-blue-600 cursor-pointer"
              onClick={() => setShowLogin(true)}
            >
              Login
            </span>
          </p>
        </div>
      </div>
    );
  }
  

  return (
    <div className="p-4">

    {/* Create Log Modal */}
      {showCreateLog && (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white p-6 rounded shadow-md w-[400px]">
        <h2 className="text-xl font-bold mb-4">New Nature Log</h2>
  
        {Object.keys(newLog).map((field) => (
          <input
            key={field}
            type={field === "TimeObserved" ? "time" : "text"}
            placeholder={field}
            value={newLog[field]}
            onChange={(e) =>
              setNewLog({ ...newLog, [field]: e.target.value })
            }
            className="border px-2 py-1 mb-2 w-full"
          />
        ))}
  
        <button
          onClick={handleCreateLog}
          className="px-3 py-2 bg-green-600 text-white rounded w-full"
        >
          Submit Log Entry
        </button>

        <button
          onClick={handleRunWeatherUpdate}
          className="px-3 py-2 bg-teal-600 text-white rounded"
        >
          Run temperature Update
        </button>
        <button
          onClick={() => setShowCreateLog(false)}
          className="px-3 py-2 bg-gray-400 text-black rounded w-full mt-2"
        >
          Cancel
        </button>
      </div>
    </div>
  )}

  {/* Edit Log Modal */}
  {showEditLog && editLog && (
  <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
    <div className="bg-white p-6 rounded shadow-md w-[400px]">
      <h2 className="text-xl font-bold mb-4">Edit Log #{editLog.LogId}</h2>

      {Object.keys(editLog).map((field) => {
        if (field === "LogId" || field === "UserId" || field === "WildlifeId") {
          return null; 
        }

        return (
          <input
            key={field}
            type={field === "TimeObserved" ? "time" : "text"}
            placeholder={field}
            value={editLog[field] ?? ""}
            onChange={(e) =>
              setEditLog({ ...editLog, 
                [field]: field === "Day" || field === "Year" ? Number(e.target.value) || "" : e.target.value
              })
            }
            className="border px-2 py-1 mb-2 w-full"
          />
        );
      })}

      <button
        onClick={() => handleEditLog(editLog)}
        className="px-3 py-2 bg-yellow-600 text-white rounded w-full"
      >
        Save Changes
      </button>

      <button
        onClick={() => setShowEditLog(false)}
        className="px-3 py-2 bg-gray-400 text-black rounded w-full mt-2"
      >
        Cancel
      </button>
     </div>
   </div>
  )}

  {/* Stored Procedure Modal */}
  {showProcModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded shadow-md w-[350px]">
            <h2 className="text-xl font-bold mb-4">Filter Logs</h2>
            
            <label className="block text-sm font-medium text-gray-700">Start Date</label>
            <input 
              type="date"
              className="border px-2 py-1 mb-2 w-full"
              value={procInputs.startDate}
              onChange={e => setProcInputs({...procInputs, startDate: e.target.value})}
            />

            <label className="block text-sm font-medium text-gray-700">End Date</label>
            <input 
              type="date"
              className="border px-2 py-1 mb-2 w-full"
              value={procInputs.endDate}
              onChange={e => setProcInputs({...procInputs, endDate: e.target.value})}
            />

            <label className="block text-sm font-medium text-gray-700">Building Name</label>
            <input 
              type="text"
              placeholder="e.g. Siebel Center"
              className="border px-2 py-1 mb-4 w-full"
              value={procInputs.buildingCode}
              onChange={e => setProcInputs({...procInputs, buildingCode: e.target.value})}
            />

            <button
              onClick={handleRunStoredProc}
              className="px-3 py-2 bg-blue-600 text-white rounded w-full"
            >
              Run Procedure
            </button>

            <button
              onClick={() => setShowProcModal(false)}
              className="px-3 py-2 bg-gray-400 text-black rounded w-full mt-2"
            >
              Cancel
            </button>
          </div>
        </div>
      )}


      <h1 className="text-2xl font-bold mb-4">Nature Navigator DB Explorer</h1>

      {/* Search bar */}
      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or logid..."
          className="border px-2 py-1 rounded mr-2"
        />
        <button
          onClick={handleSearch}
          className="px-3 py-1 bg-green-600 text-white rounded"
        >
          Search
        </button>
      </div>
      
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setShowCreateLog(true)}
          className="px-3 py-2 bg-purple-600 text-white rounded"
        >   Create New Log Entry
        </button>
        <button
          onClick={() => setShowProcModal(true)}
          className="px-3 py-2 bg-indigo-600 text-white rounded"
        >
          Building Actvity Report
        </button>
      </div>

      {/* Table selector buttons */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {tables.filter((t) => {
          if(t === "Users" && !allowedUsers.includes(Number(userId))) { return false; }
          return true;
        })
        .map((t) =>
          <button
            key={t}
            onClick={() => setSelected(t)}
            className={`px-3 py-1 rounded ${
              selected === t ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            {t}
          </button>
        )}
      </div>

      {/* Selected table contents */}
      {selected && (
        <>
          <h2 className="text-xl font-semibold mb-2">{selected}</h2>

          {(selected === "GeoLocations" || selected === "UIUCBuildings") ? (
            // show map on the left and table on the right for these spatial tables
            <div style={{ display: "flex", gap: "20px", alignItems: "flex-start" }}>
              <div style={{ flexShrink: 0 }}>
                <MapView
                  width="350px"
                  height="600px"
                  zoom={14}
                  locations={rows.map(toMapLocation).filter(Boolean)}
                />
              </div>

              <div style={{ flex: 1, overflowX: "auto" }}>
                <table className="min-w-full border border-gray-400 text-sm">
                  <thead>
                    {rows[0] && (
                      <tr>
                        {Object.keys(rows[0]).map((col) => (
                          <th key={col} className="border px-2 py-1 bg-gray-100">{col}</th>
                        ))}
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        {Object.values(r).map((val, j) => (
                          <td key={j} className="border px-2 py-1">{String(val)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            // default non-map table rendering
            <table className="min-w-full border border-gray-400 text-sm">
              <thead>
                {rows[0] && (
                  <tr>
                    {Object.keys(rows[0]).map((col) => (
                      <th key={col} className="border px-2 py-1 bg-gray-100">{col}</th>
                    ))}
                    {selected === "NatureLoggings" && (
                      <th className="border px-2 py-1 bg-gray-100">Actions</th>
                    )}
                  </tr>
                )}
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    {Object.values(r).map((val, j) => (
                      <td key={j} className="border px-2 py-1">{String(val)}</td>
                    ))}
                    {selected === "NatureLoggings" && (
                      <td className="border px-2 py-1">
                        {Number(r.UserId) === Number(userId) ? (
                          <>
                            <button
                              className="px-2 py-1 bg-yellow-600 text-white rounded mr-2"
                              onClick={() => {
                                setEditLog(r);
                                setShowEditLog(true);
                              }}
                            >
                              Edit
                            </button>

                            <button
                              className="px-2 py-1 bg-red-600 text-white rounded"
                              onClick={() => handleDeleteLog(r.LogId)}
                            >
                              Delete
                            </button>
                          </>
                        ) : null}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {/* Search results table */}
      {searchResults.length > 0 && (
        <div style={{ display: "flex", gap: "20px", alignItems: "flex-start" }}>
          <div style={{ flexShrink: 0 }}>
            <MapView
              width="350px"
              height="600px"
              zoom={13}
              locations={mapLocations}
            />
          </div>

          <div style={{ flex: 1, overflowX: "auto" }}>
            <h2 className="text-xl font-semibold mt-0 mb-2">Results for "{search}"</h2>
            <table className="min-w-full border border-gray-400 text-sm">
              <thead>
                <tr>
                  {Object.keys(searchResults[0]).map((col) => (
                    <th key={col} className="border px-2 py-1 bg-gray-100">{col}</th>
                  ))}
                  <th className="border px-2 py-1 bg-gray-100">Actions</th>
                </tr>
              </thead>
              <tbody>
                {searchResults.map((r, i) => (
                  <tr key={i}>
                    {Object.values(r).map((val, j) => (
                      <td key={j} className="border px-2 py-1">{String(val)}</td>
                    ))}

                    <td className="border px-2 py-1">
                      {Number(r.UserId) === Number(userId) ? (
                        <>
                          <button
                            className="px-2 py-1 bg-yellow-600 text-white rounded mr-2"
                            onClick={() => {
                              setEditLog(r);
                              setShowEditLog(true);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteLog(r.LogId)}
                            className="px-2 py-1 bg-red-600 text-white rounded"
                          >
                            Delete
                          </button>
                        </>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stored Procedure Results Tables (UPDATED) */}
      {/* Defensive check for procResults existence before checking inner arrays */}
      {(procResults && (procResults.monthlyReport.length > 0 || procResults.wildlifeSummary.length > 0)) && (
        <>
          <h2 className="text-xl font-semibold mt-6 mb-2">
            Procedure Results for Building: {procInputs.buildingCode} (Date Range: {procInputs.startDate} to {procInputs.endDate})
          </h2>

          {/* Table 1: Monthly Sighting Report */}
          {procResults.monthlyReport?.length > 0 && (
            <>
            <h3 className="text-lg font-medium mb-1 mt-4 text-indigo-700">1. Monthly Sighting Count</h3>
            <table className="min-w-full border border-gray-400 text-sm mb-4">
              <thead>
                <tr>
                  {Object.keys(procResults.monthlyReport[0] ?? {}).map((col) => (
                    <th 
                      key={col} 
                      className={`border px-2 py-1 bg-indigo-50 text-indigo-800 ${col === 'Number of Sightings' || col === 'Year' ? 'text-center' : ''}`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {procResults.monthlyReport.map((r, i) => (
                  <tr key={`monthly-${i}`}>
                    {Object.entries(r).map(([key, val], j) => (
                      <td 
                        key={j} 
                        className={`border px-2 py-1 ${key === 'Number of Sightings' || key === 'Year' ? 'text-center' : ''}`}
                      >
                        {String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            </>
          )}
          
          {/* Table 2: Wildlife Summary Report */}
          {procResults.wildlifeSummary?.length > 0 && (
            <>
            <h3 className="text-lg font-medium mb-1 mt-4 text-indigo-700">2. Wildlife Species Summary</h3>
            <table className="min-w-full border border-gray-400 text-sm">
              <thead>
                <tr>
                  {Object.keys(procResults.wildlifeSummary[0] ?? {}).map((col) => (
                    <th 
                      key={col} 
                      className={`border px-2 py-1 bg-indigo-50 text-indigo-800 ${col === 'Number of Sightings' ? 'text-center' : ''}`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {procResults.wildlifeSummary.map((r, i) => (
                  <tr key={`wildlife-${i}`}>
                    {Object.entries(r).map(([key, val], j) => (
                      <td 
                        key={j} 
                        className={`border px-2 py-1 ${key === 'Number of Sightings' ? 'text-center' : ''}`}
                      >
                        {}
                        {key === 'Last Sighting' ? formatDateOnly(val) : String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            </>
          )}
        </>
      )}
{/* Weather Transaction Report */}
      {showWeatherReport && weatherReportData.length > 0 && (
        <>
          <h2 className="text-xl font-semibold mt-6 mb-2 text-teal-800">
            Winter Watcher Leaderboard (Transaction Result)
          </h2>
          <p className="text-sm text-gray-600 mb-2">
            The database has been updated. The following users have sightings during sub-freezing conditions:
          </p>
          <table className="min-w-full border border-gray-400 text-sm">
            <thead>
              <tr>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800">User Name</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800">Email</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800 text-center">Sightings Count</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800 text-center">Min Temp (°F)</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800 text-center">Max Temp (°F)</th>
              </tr>
            </thead>
            <tbody>
              {weatherReportData.map((r, i) => (
                <tr key={i}>
                  <td className="border px-2 py-1">{r.UserName}</td>
                  <td className="border px-2 py-1">{r.Email}</td>
                  <td className="border px-2 py-1 text-center font-bold">{r.ExtremeWeatherSightings}</td>
                  <td className="border px-2 py-1 text-center text-blue-600">{r.ColdestTempEncountered}</td>
                  <td className="border px-2 py-1 text-center text-red-600">{r.WarmestTempEncountered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {/* Weather Transaction Report */}
      {showWeatherReport && weatherReportData.length > 0 && (
        <>
          <h2 className="text-xl font-semibold mt-6 mb-2 text-teal-800">
            Winter Watcher Leaderboard (Transaction Result)
          </h2>
          <p className="text-sm text-gray-600 mb-2">
            The database has been updated. The following users have sightings during sub-freezing conditions:
          </p>
          <table className="min-w-full border border-gray-400 text-sm">
            <thead>
              <tr>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800">User Name</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800">Email</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800 text-center">Sightings Count</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800 text-center">Min Temp (°F)</th>
                <th className="border px-2 py-1 bg-teal-50 text-teal-800 text-center">Max Temp (°F)</th>
              </tr>
            </thead>
            <tbody>
              {weatherReportData.map((r, i) => (
                <tr key={i}>
                  <td className="border px-2 py-1">{r.UserName}</td>
                  <td className="border px-2 py-1">{r.Email}</td>
                  <td className="border px-2 py-1 text-center font-bold">{r.ExtremeWeatherSightings}</td>
                  <td className="border px-2 py-1 text-center text-blue-600">{r.ColdestTempEncountered}</td>
                  <td className="border px-2 py-1 text-center text-red-600">{r.WarmestTempEncountered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

export default App;
