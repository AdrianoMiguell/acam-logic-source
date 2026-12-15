from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = 'Envia um e-mail de teste para validar a configuração de e-mail. Uso: manage.py testar_email destino@exemplo.com'

    def add_arguments(self, parser):
        parser.add_argument('destino', help='E-mail que receberá a mensagem de teste')

    def handle(self, *args, **options):
        self.stdout.write(f"Backend : {settings.EMAIL_BACKEND}")
        self.stdout.write(f"Servidor: {settings.EMAIL_HOST}:{settings.EMAIL_PORT} (TLS={settings.EMAIL_USE_TLS})")
        self.stdout.write(f"Remetente: {settings.DEFAULT_FROM_EMAIL}")
        try:
            enviados = send_mail(
                'ACAM - Teste de e-mail',
                'Se você recebeu esta mensagem, o envio de e-mails do sistema ACAM está funcionando.',
                settings.DEFAULT_FROM_EMAIL,
                [options['destino']],
                fail_silently=False,
            )
        except Exception as exc:
            raise CommandError(f'Falha no envio: {exc}')
        self.stdout.write(self.style.SUCCESS(f'OK: {enviados} e-mail(s) entregue(s) ao backend de e-mail.'))
        if 'console' in settings.EMAIL_BACKEND:
            self.stdout.write(self.style.WARNING('Backend de console: nada foi enviado de verdade (apenas impresso acima).'))
