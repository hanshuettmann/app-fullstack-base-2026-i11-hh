class Main {
    private readonly httpClient = new HttpClient();

    private readonly deviceList = document.getElementById("dFormulario");
    private readonly statusMessage = document.getElementById("estadoDispositivos");
    private readonly refreshButton = document.getElementById("btnConsultar") as HTMLButtonElement;

    private readonly addDeviceForm = document.getElementById("formAgregarDispositivo") as HTMLFormElement;
    private readonly addDeviceError = document.getElementById("errorAgregarDispositivo");
    private readonly addDeviceButton = document.getElementById("btnGuardar") as HTMLButtonElement;

    private readonly editDeviceModal = document.getElementById("modalEditarDispositivo");
    private readonly editDeviceForm = document.getElementById("formEditarDispositivo") as HTMLFormElement;
    private readonly editDeviceName = document.getElementById("iEditarNombre") as HTMLInputElement;
    private readonly editDeviceDescription = document.getElementById("iEditarDescripcion") as HTMLTextAreaElement;
    private readonly editDeviceError = document.getElementById("errorEditarDispositivo");
    private readonly editDeviceButton = document.getElementById("btnGuardarCambios") as HTMLButtonElement;
    private readonly cancelEditButton = document.getElementById("btnCancelarEditar") as HTMLButtonElement;

    private readonly deleteDeviceModal = document.getElementById("modalEliminarDispositivo");
    private readonly deleteDeviceTitle = document.getElementById("tituloEliminarDispositivo");
    private readonly deleteDeviceError = document.getElementById("errorEliminarDispositivo");
    private readonly deleteDeviceButton = document.getElementById("btnConfirmarEliminar") as HTMLButtonElement;
    private readonly cancelDeleteButton = document.getElementById("btnCancelarEliminar") as HTMLButtonElement;

    private deviceToEditId: number | null = null;
    private deviceToDelete: Device | null = null;
    
    private addDeviceFormVersion = 0;
    private deviceListVersion = 0;
    private pendingUpdates = 0;

    public initialize(): void {
        //Init Modals
        M.Modal.init(document.querySelectorAll(".modal"));

        //Init consultar button to refresh device list
        this.refreshButton.addEventListener("click", () => this.findDevices());

        //Init Add Device form
        this.addDeviceForm.addEventListener("submit", (event) => {
            event.preventDefault();
            this.createDevice();
        });

        //Init cancel button to clean form on cancel
        document.getElementById("btnCancelarAgregar").addEventListener("click", () => this.resetAddDeviceForm());
        this.addDeviceButton.disabled = false;

        //Init Edit devices form
        this.editDeviceForm.addEventListener("submit", (event) => {
            event.preventDefault();
            this.updateDeviceDetails();
        });

        //Init delete button and its handler
        this.deleteDeviceButton.addEventListener("click", () => this.deleteDevice());

        //Load device list on init
        this.findDevices();
    }

    private async createDevice(): Promise<void> {
        //Block call if the button is disabled
        if (this.addDeviceButton.disabled) {
            return;
        }

        const formVersion = this.addDeviceFormVersion;
        const formData = new FormData(this.addDeviceForm);

        //Build new device
        const device = {
            name: String(formData.get("name")).trim(),
            description: String(formData.get("description")),
            type: Number(formData.get("type"))
        };

        //Pause inputs
        this.addDeviceButton.disabled = true;
        this.addDeviceError.textContent = "";

        try {
            const response = await this.httpClient.sendRequest("POST", "/devices", device);

            if (!response.ok) {
                const error = await response.json();
                if (formVersion === this.addDeviceFormVersion) {
                    this.addDeviceError.textContent = error.mensaje || "No se pudo agregar el dispositivo";
                }
                return;
            }

            //Close modal instance
            if (formVersion === this.addDeviceFormVersion) {
                this.resetAddDeviceForm();
                M.Modal.getInstance(document.getElementById("modal1")).close();
            }

            //Show success message and update list
            M.toast({ html: "Dispositivo agregado", classes: "rounded correcto green darken-4 white-text" });
            this.findDevices();
        } catch (error) {
            console.error("No se pudo agregar el dispositivo", error);
            if (formVersion === this.addDeviceFormVersion) {
                this.addDeviceError.textContent = "No se pudo agregar el dispositivo";
            }
        } finally {
            this.addDeviceButton.disabled = false;
        }
    }

    private resetAddDeviceForm(): void {
        this.addDeviceFormVersion++;
        this.addDeviceForm.reset();
        this.addDeviceError.textContent = "";
        M.updateTextFields();
    }

    private async deleteDevice(): Promise<void> {
        //Get device to delete
        const device = this.deviceToDelete;
        if (!device || this.deleteDeviceButton.disabled) {
            return;
        }

        //Pause inputs
        const modal = M.Modal.getInstance(this.deleteDeviceModal);
        this.deleteDeviceButton.disabled = true;
        this.cancelDeleteButton.disabled = true;
        modal.options.dismissible = false;
        this.deleteDeviceError.textContent = "";

        try {
            const response = await this.httpClient.sendRequest("DELETE", "/devices/" + device.id);
            if (!response.ok) {
                const error = await response.json().catch(() => null);
                this.deleteDeviceError.textContent =
                    (error && error.mensaje) || "No se pudo eliminar el dispositivo";
                if (response.status === 404) {
                    this.findDevices();
                }
                return;
            }
        } catch (error) {
            console.error("No se pudo eliminar el dispositivo", error);
            this.deleteDeviceError.textContent = "No se pudo eliminar el dispositivo";
            return;
        } finally {
            modal.options.dismissible = true;
            this.deleteDeviceButton.disabled = false;
            this.cancelDeleteButton.disabled = false;
        }

        this.deviceToDelete = null;
        modal.close();

        //Remove corresponding li
        const name = document.getElementById(`nombre-dispositivo-${device.id}`);
        if (name) {
            name.closest("li").remove();
        }

        this.deviceList.hidden = this.deviceList.childElementCount === 0;

        M.toast({ html: "Dispositivo eliminado", classes: "rounded correcto green darken-4 white-text" });

        //Refresh list
        this.findDevices();
    }

    private async findDevices(): Promise<void> {
        const listVersion = ++this.deviceListVersion;
        this.refreshButton.disabled = true;
        this.statusMessage.textContent = "Cargando dispositivos...";

        //Pause inputs
        const controls = this.deviceList.querySelectorAll<HTMLInputElement>("input");
        controls.forEach((control) => { control.disabled = true; });

        try {
            const response = await this.httpClient.sendRequest("GET", "/devices");
            if (listVersion !== this.deviceListVersion) {
                return;
            }
            if (!response.ok) {
                this.statusMessage.textContent = `No se pudo cargar la lista de dispositivos (HTTP ${response.status})`;
                return;
            }

            const devices: Device[] = await response.json();
            if (listVersion !== this.deviceListVersion) {
                return;
            }
            this.renderDevices(devices);

            this.statusMessage.textContent = devices.length === 0 ? "No hay dispositivos" : "";

        } catch (error) {
            console.error("No se pudo cargar la lista de dispositivos", error);
            
            if (listVersion === this.deviceListVersion) {
                this.statusMessage.textContent = "No se pudo cargar la lista de dispositivos";
            }
        } finally {
            if (listVersion === this.deviceListVersion) {
                controls.forEach((control) => { control.disabled = false; });
                this.refreshButton.disabled = this.pendingUpdates > 0;
            }
        }
    }

    private renderDevices(devices: Device[]): void {
        //Load templates
        const deviceTemplate = document.getElementById("plantillaDispositivo") as HTMLTemplateElement;
        const switchTemplate = document.getElementById("plantillaSwitch") as HTMLTemplateElement;
        const levelsTemplate = document.getElementById("plantillaNiveles") as HTMLTemplateElement;

        const rows = document.createDocumentFragment();

        for (const device of devices) {
            const row = deviceTemplate.content.cloneNode(true) as DocumentFragment;
            const isSwitch = device.type === 0;

            //Populate corresponding device name and id to identify each
            const name = row.querySelector(".title");
            name.id = `nombre-dispositivo-${device.id}`;
            name.textContent = device.name;

            //Use the labels from templates to build each li element with the corresponding data
            row.querySelector("[data-descripcion]").textContent = device.description;
            row.querySelector("[data-tipo]").textContent = isSwitch ? "Switch" : "Multinivel";
            row.querySelector(".material-icons").textContent = isSwitch ? "power_settings_new" : "settings_power";

            //Control device type to render corresponding li
            const controlTemplate = isSwitch ? switchTemplate : levelsTemplate;
            const controlColumn = row.querySelector("[data-control]");
            controlColumn.appendChild(controlTemplate.content.cloneNode(true));
            const controls = controlColumn.querySelectorAll<HTMLInputElement>("input");

            if (isSwitch) {
                controls[0].setAttribute("aria-labelledby", name.id);
            } else {
                const group = controlColumn.querySelector('[role="radiogroup"]');
                group.setAttribute("aria-labelledby", name.id);
            }

            //Configure inputs to handle device update
            controls.forEach((control) => {
                if (control.type === "radio") {
                    control.name = "estado-dispositivo-" + device.id;
                }
                control.checked = Number(control.value) === device.state;

                //Add listener and handler to update device state with the change
                control.addEventListener("change", () => {
                    const state = control.checked ? Number(control.value) : 0;
                    this.updateDeviceState(device, state, controls);
                });
            });

            //Prepare Edit button to populate the form to update it
            const editButton = row.querySelector('[data-target="modalEditarDispositivo"]');
            editButton.setAttribute("aria-label", `Editar ${device.name}`);
            editButton.addEventListener("click", () => this.populateEditForm(device));

            const deleteButton = row.querySelector('[data-target="modalEliminarDispositivo"]');
            deleteButton.setAttribute("aria-label", `Eliminar ${device.name}`);
            deleteButton.addEventListener("click", () => {
                //assign corresponding device to delete
                this.deviceToDelete = device;
                this.deleteDeviceTitle.textContent = `¿Eliminar «${device.name}»?`;
                this.deleteDeviceError.textContent = "";
            });

            rows.appendChild(row);
        }

        this.deviceList.textContent = "";
        this.deviceList.appendChild(rows);
        this.deviceList.hidden = devices.length === 0;
    }

    private populateEditForm(device: Device): void {
        const type = document.getElementById("iEditarTipo") as HTMLSelectElement;

        this.deviceToEditId = device.id;
        this.editDeviceName.value = device.name;
        this.editDeviceDescription.value = device.description;
        this.editDeviceError.textContent = "";
        this.editDeviceButton.disabled = false;
        type.value = String(device.type);
        M.FormSelect.init(type);
        M.updateTextFields();
    }

    private async updateDeviceDetails(): Promise<void> {
        //get corresponding device id
        const id = this.deviceToEditId;
        if (id === null || this.editDeviceButton.disabled) {
            return;
        }

        //get updates from inputs
        const changes = {
            name: this.editDeviceName.value.trim(),
            description: this.editDeviceDescription.value
        };

        const modal = M.Modal.getInstance(this.editDeviceModal);
        this.editDeviceError.textContent = "";
        this.editDeviceButton.disabled = true;
        this.cancelEditButton.disabled = true;
        this.editDeviceName.readOnly = true;
        this.editDeviceDescription.readOnly = true;
        modal.options.dismissible = false;

        const errorMessage = "No se pudo actualizar el dispositivo";
        try {
            const response = await this.httpClient.sendRequest("PATCH", "/devices/" + id, changes);
            if (!response.ok) {
                const error = await response.json().catch(() => null);
                this.editDeviceError.textContent = (error && error.mensaje) || errorMessage;
                if (response.status === 404) {
                    this.findDevices();
                }
                return;
            }
        } catch (error) {
            console.error(errorMessage, error);
            this.editDeviceError.textContent = errorMessage;
            return;
        } finally {
            modal.options.dismissible = true;
            this.editDeviceName.readOnly = false;
            this.editDeviceDescription.readOnly = false;
            this.cancelEditButton.disabled = false;
            this.editDeviceButton.disabled = false;
        }

        this.deviceToEditId = null;
        modal.close();

        M.toast({ html: "Dispositivo actualizado", classes: "rounded correcto green darken-4 white-text" });
        
        //Refresh list
        this.findDevices();
    }

    private async updateDeviceState(
        device: Device, state: number, controls: NodeListOf<HTMLInputElement>
    ): Promise<void> {
        this.pendingUpdates++;

        //Pause inputs
        this.refreshButton.disabled = true;
        controls.forEach((control) => { control.disabled = true; });

        try {
            const response = await this.httpClient.sendRequest("PATCH", "/devices/" + device.id, { state });
            if (response.ok) {
                device.state = state;
                M.toast({ html: "Estado actualizado", classes: "rounded correcto green darken-4 white-text" });
            } else {
                M.toast({ html: `Error al cambiar el estado (HTTP ${response.status})`, classes: "rounded red darken-4 white-text" });
            }
        } catch (error) {
            console.error("No se pudo cambiar el estado del dispositivo", error);
            M.toast({ html: "No se pudo cambiar el estado del dispositivo", classes: "rounded red darken-4 white-text" });
        } finally {
            controls.forEach((control) => {
                control.checked = Number(control.value) === device.state;
                control.disabled = false;
            });
            this.pendingUpdates--;
            this.refreshButton.disabled = this.pendingUpdates > 0;
        }
    }
}

declare var M;

document.addEventListener("DOMContentLoaded", () => {
    const main = new Main();
    main.initialize();
});
