import Swal, { SweetAlertOptions } from 'sweetalert2';
import { i18n } from 'next-i18next';
import { translateMessage } from './i18n';
import 'animate.css';
import { Messages } from './config';

const openAlerts = new Set<() => void>();
export const refreshLocalizedAlerts = () => openAlerts.forEach((refresh) => refresh());

// Keep an open confirmation/error in sync with the existing language instance.
async function localizedAlert(options: SweetAlertOptions) {
	const translated = (): SweetAlertOptions => ({
		...options,
		...(typeof options.title === 'string' ? { title: translateMessage(options.title) } : {}),
		...(typeof options.text === 'string' ? { text: translateMessage(options.text) } : {}),
		confirmButtonText: i18n?.t(options.confirmButtonText ?? 'Confirm') ?? 'Confirm',
		cancelButtonText: i18n?.t('Cancel') ?? 'Cancel',
	});
	const refresh = () => {
		if (Swal.isVisible()) Swal.update(translated());
	};
	i18n?.on('languageChanged', refresh);
	openAlerts.add(refresh);
	try {
		return await Swal.fire(translated());
	} finally {
		i18n?.off('languageChanged', refresh);
		openAlerts.delete(refresh);
	}
}

export const sweetErrorHandling = async (err: any) => {
	await localizedAlert({
		icon: 'error',
		text: err.message,
		showConfirmButton: false,
	});
};

export const sweetTopSuccessAlert = async (msg: string, duration: number = 2000) => {
	await localizedAlert({
		position: 'center',
		icon: 'success',
		title: msg.replace('Definer: ', ''),
		showConfirmButton: false,
		timer: duration,
	});
};

export const sweetContactAlert = async (msg: string, duration: number = 10000) => {
	await Swal.fire({
		title: msg,
		showClass: {
			popup: 'animate__bounceIn',
		},
		showConfirmButton: false,
		timer: duration,
	}).then();
};

export const sweetConfirmAlert = (msg: string) => {
	return new Promise(async (resolve, reject) => {
		await localizedAlert({
			icon: 'question',
			text: msg,
			showClass: {
				popup: 'animate__bounceIn',
			},
			showCancelButton: true,
			showConfirmButton: true,
			confirmButtonColor: '#e92C28',
			cancelButtonColor: '#bdbdbd',
		}).then((response) => {
			if (response?.isConfirmed) resolve(true);
			else resolve(false);
		});
	});
};

export const sweetLoginConfirmAlert = (msg: string) => {
	return new Promise(async (resolve, reject) => {
		await localizedAlert({
			text: msg,
			showCancelButton: true,
			showConfirmButton: true,
			color: '#212121',
			confirmButtonColor: '#e92C28',
			cancelButtonColor: '#bdbdbd',
			confirmButtonText: 'Login',
		}).then((response) => {
			if (response?.isConfirmed) resolve(true);
			else resolve(false);
		});
	});
};

export const sweetErrorAlert = async (msg: string, duration: number = 3000) => {
	await localizedAlert({
		icon: 'error',
		title: msg,
		showConfirmButton: false,
		timer: duration,
	});
};

export const sweetMixinErrorAlert = async (msg: string, duration: number = 3000) => {
	await localizedAlert({
		icon: 'error',
		title: msg,
		showConfirmButton: false,
		timer: duration,
	});
};

export const sweetMixinSuccessAlert = async (msg: string, duration: number = 2000) => {
	await localizedAlert({
		icon: 'success',
		title: msg,
		showConfirmButton: false,
		timer: duration,
	});
};

export const sweetBasicAlert = async (text: string) => {
	await localizedAlert({ text });
};

export const sweetErrorHandlingForAdmin = async (err: any) => {
	const errorMessage = err.message ?? Messages.error1;
	await localizedAlert({
		icon: 'error',
		text: errorMessage,
		showConfirmButton: false,
	});
};

export const sweetTopSmallSuccessAlert = async (
	msg: string,
	duration: number = 2000,
	enable_forward: boolean = false,
) => {
	await localizedAlert({
		icon: 'success',
		title: msg,
		toast: true,
		position: 'top-end',
		showConfirmButton: false,
		timer: duration,
		timerProgressBar: true,
	}).then((data) => {
		if (enable_forward) {
			window.location.reload();
		}
	});
};
