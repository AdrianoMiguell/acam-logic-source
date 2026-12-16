from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import Socio, Parceiro, Beneficio, Mensalidade, UsuarioCustom, Configuracao

admin.site.register(Socio)
admin.site.register(Parceiro)
admin.site.register(Beneficio)
admin.site.register(Mensalidade)
admin.site.register(Configuracao)

@admin.register(UsuarioCustom)
class UsuarioCustomAdmin(UserAdmin):
    list_display = ['username', 'email', 'perfil', 'cargo_associacao', 'is_staff', 'is_active']
    search_fields = ['username', 'email', 'cpf', 'telefone', 'cargo_associacao']
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Informações Pessoais', {'fields': ('first_name', 'last_name', 'username', 'cpf', 'telefone', 'data_nascimento')}),
        ('Localização', {'fields': ('cep', 'estado', 'cidade', 'bairro', 'rua', 'numero', 'complemento')}),
        ('Permissões', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Datas Importantes', {'fields': ('last_login', 'date_joined')}),
        ('Perfil ACAM', {'fields': ('perfil', 'cargo_associacao', 'socio', 'status_solicitacao', 'recusas_count', 'proxima_solicitacao_em')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('username', 'email', 'password', 'perfil', 'socio'),
        }),
    )

