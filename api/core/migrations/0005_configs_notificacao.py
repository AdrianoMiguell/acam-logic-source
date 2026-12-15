from django.db import migrations

CONFIGS = [
    {
        'chave': 'notificar_admins_email',
        'nome': 'Notificar administradores por e-mail',
        'valor': 'true',
        'descricao': "Envia e-mail aos administradores quando houver novo cadastro para validar/vincular ('true' ou 'false').",
    },
    {
        'chave': 'emails_notificacao_extras',
        'nome': 'E-mails extras para notificação',
        'valor': '',
        'descricao': 'Lista de e-mails adicionais (separados por vírgula) que também recebem os avisos de novos cadastros.',
    },
]


def criar_configs(apps, schema_editor):
    Configuracao = apps.get_model('core', 'Configuracao')
    for c in CONFIGS:
        Configuracao.objects.get_or_create(chave=c['chave'], defaults=c)


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0004_separar_nomes_existentes'),
    ]

    operations = [
        migrations.RunPython(criar_configs, migrations.RunPython.noop),
    ]
